import { createHmac } from 'crypto';
import { IsNull, LessThanOrEqual, Repository } from 'typeorm';
import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import type { DeliveryResponse } from '@repo/shared';

import { Delivery } from '../entities/delivery.entity';
import { Email } from '../entities/email.entity';
import { Endpoint } from '../entities/endpoint.entity';
import { Extraction } from '../entities/extraction.entity';
import { Skill } from '../entities/skill.entity';
import { Webhook } from '../entities/webhook.entity';
import env from '../env';

const RETRY_DELAYS_SEC = [10, 30, 120, 600, 3600, 14400, 43200, 86400];

@Injectable()
export class DeliveriesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DeliveriesService.name);
  private sweeper: NodeJS.Timeout | null = null;

  constructor(
    @InjectRepository(Delivery)
    private readonly deliveryRepo: Repository<Delivery>,
    @InjectRepository(Webhook)
    private readonly webhookRepo: Repository<Webhook>,
    @InjectRepository(Extraction)
    private readonly extractionRepo: Repository<Extraction>,
    @InjectRepository(Email) private readonly emailRepo: Repository<Email>,
    @InjectRepository(Endpoint)
    private readonly endpointRepo: Repository<Endpoint>,
    @InjectRepository(Skill) private readonly skillRepo: Repository<Skill>,
  ) {}

  // Periodic sweeper for retries. Boots a single in-process tick every 10s.
  // Good enough for MVP / single-instance deployment. Replace with Bull in v2.
  // Skipped in test runs to avoid timers outliving the closed app's DB.
  onModuleInit(): void {
    if (env.NODE_ENV === 'test') return;
    this.sweeper = setInterval(() => {
      this.flushPending().catch((e) => this.logger.error(e));
    }, 10_000);
  }

  onModuleDestroy(): void {
    if (this.sweeper) {
      clearInterval(this.sweeper);
      this.sweeper = null;
    }
  }

  /**
   * Enqueue a fresh delivery for an extraction and try once immediately.
   * Returns the (possibly already-attempted) Delivery.
   */
  async enqueue(extractionId: string, webhookId: string): Promise<Delivery> {
    const delivery = await this.deliveryRepo.save({
      extractionId,
      webhookId,
      attempt: 0,
      status: 'pending',
      statusCode: null,
      responseBody: null,
      sentAt: null,
      nextRetryAt: null,
    });
    void this.attempt(delivery.id);
    return delivery;
  }

  async listForWebhook(
    webhookId: string,
    userId: string,
  ): Promise<DeliveryResponse[]> {
    const webhook = await this.webhookRepo.findOneBy({ id: webhookId });
    if (!webhook) throw new NotFoundException(`Webhook ${webhookId} not found`);
    if (webhook.userId !== userId) {
      throw new ForbiddenException('You do not own this webhook');
    }

    const deliveries = await this.deliveryRepo.find({
      where: { webhookId },
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return deliveries.map((d) => this.toResponse(d, webhook.url));
  }

  async listForExtraction(extractionId: string): Promise<Delivery[]> {
    return this.deliveryRepo.find({
      where: { extractionId },
      order: { createdAt: 'ASC' },
    });
  }

  async replay(id: string, userId: string): Promise<Delivery> {
    const delivery = await this.deliveryRepo.findOneBy({ id });
    if (!delivery) throw new NotFoundException(`Delivery ${id} not found`);
    const webhook = await this.webhookRepo.findOneBy({
      id: delivery.webhookId,
    });
    if (!webhook || webhook.userId !== userId) {
      throw new ForbiddenException('You do not own this delivery');
    }
    delivery.status = 'pending';
    delivery.attempt = 0;
    delivery.statusCode = null;
    delivery.responseBody = null;
    delivery.nextRetryAt = null;
    await this.deliveryRepo.save(delivery);
    void this.attempt(delivery.id);
    return delivery;
  }

  toResponse(d: Delivery, url: string): DeliveryResponse {
    return {
      id: d.id,
      webhookId: d.webhookId,
      webhookUrl: url,
      extractionId: d.extractionId,
      attempt: d.attempt,
      status: d.status,
      statusCode: d.statusCode,
      responseBody: d.responseBody?.slice(0, 4000) ?? null,
      sentAt: d.sentAt?.toISOString() ?? null,
      nextRetryAt: d.nextRetryAt?.toISOString() ?? null,
      createdAt: d.createdAt.toISOString(),
    };
  }

  private async flushPending(): Promise<void> {
    const now = new Date();
    // "Pending and (never tried OR retry is due)"
    const ready = await this.deliveryRepo.find({
      where: [
        { status: 'pending', nextRetryAt: IsNull() },
        { status: 'pending', nextRetryAt: LessThanOrEqual(now) },
      ],
      take: 50,
    });
    for (const d of ready) {
      await this.attempt(d.id);
    }
  }

  private async attempt(deliveryId: string): Promise<void> {
    const delivery = await this.deliveryRepo.findOneBy({ id: deliveryId });
    if (!delivery || delivery.status !== 'pending') return;

    const webhook = await this.webhookRepo.findOneBy({
      id: delivery.webhookId,
    });
    if (!webhook) {
      delivery.status = 'dead_letter';
      delivery.responseBody = 'Webhook deleted';
      await this.deliveryRepo.save(delivery);
      return;
    }

    const payload = await this.buildPayload(delivery.extractionId);
    if (!payload) {
      delivery.status = 'dead_letter';
      delivery.responseBody = 'Extraction missing';
      await this.deliveryRepo.save(delivery);
      return;
    }

    const body = JSON.stringify(payload);
    const t = Math.floor(Date.now() / 1000);
    const sig = createHmac('sha256', webhook.secret)
      .update(`${t}.${body}`)
      .digest('hex');

    const attempt = delivery.attempt + 1;
    let statusCode: number | null = null;
    let responseBody = '';
    let ok = false;

    try {
      const res = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Emailoduct-Signature': `t=${t},v1=${sig}`,
          'X-Emailoduct-Delivery-Id': delivery.id,
          'X-Emailoduct-Event': 'extraction.delivered',
        },
        body,
        signal: AbortSignal.timeout(15_000),
      });
      statusCode = res.status;
      try {
        responseBody = (await res.text()).slice(0, 4000);
      } catch {
        responseBody = '';
      }
      ok = res.status >= 200 && res.status < 300;
    } catch (e) {
      statusCode = null;
      responseBody = e instanceof Error ? e.message : String(e);
    }

    delivery.attempt = attempt;
    delivery.statusCode = statusCode;
    delivery.responseBody = responseBody;
    delivery.sentAt = new Date();

    if (ok) {
      delivery.status = 'success';
      delivery.nextRetryAt = null;
    } else if (attempt >= RETRY_DELAYS_SEC.length) {
      delivery.status = 'dead_letter';
      delivery.nextRetryAt = null;
    } else {
      const delaySec = RETRY_DELAYS_SEC[attempt];
      delivery.status = 'pending';
      delivery.nextRetryAt = new Date(Date.now() + delaySec * 1000);
    }

    await this.deliveryRepo.save(delivery);
  }

  private async buildPayload(
    extractionId: string,
  ): Promise<Record<string, unknown> | null> {
    const extraction = await this.extractionRepo.findOneBy({
      id: extractionId,
    });
    if (!extraction) return null;

    const email = await this.emailRepo.findOneBy({ id: extraction.emailId });
    const skill = await this.skillRepo.findOneBy({ id: extraction.skillId });
    const endpoint = email
      ? await this.endpointRepo.findOneBy({ id: email.endpointId })
      : null;

    return {
      delivery_id: undefined, // filled by the request header; payload-stable id is below
      extraction_id: extraction.id,
      endpoint_id: endpoint?.id ?? null,
      received_at: new Date().toISOString(),
      email: email
        ? {
            id: email.id,
            message_id: email.messageId,
            from: email.fromAddr,
            to: email.toAddr,
            subject: email.subject,
            received_at: email.receivedAt.toISOString(),
            attachments: email.attachments,
          }
        : null,
      skill: skill
        ? {
            id: skill.id,
            name: skill.name,
            version: skill.version,
            library_slug: skill.librarySlug,
          }
        : null,
      extraction: {
        status: extraction.status,
        output: extraction.output,
        error: extraction.error,
        model: extraction.model,
      },
    };
  }
}
