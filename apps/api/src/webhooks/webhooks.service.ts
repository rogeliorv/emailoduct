import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import type { CreateWebhookDto, UpdateWebhookDto } from '@repo/shared';

import { Webhook } from '../entities/webhook.entity';

@Injectable()
export class WebhooksService {
  constructor(
    @InjectRepository(Webhook)
    private readonly webhookRepo: Repository<Webhook>,
  ) {}

  async findAllForUser(userId: string): Promise<Webhook[]> {
    return this.webhookRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOneForUser(id: string, userId: string): Promise<Webhook> {
    const webhook = await this.webhookRepo.findOneBy({ id });
    if (!webhook) throw new NotFoundException(`Webhook ${id} not found`);
    if (webhook.userId !== userId) {
      throw new ForbiddenException('You do not own this webhook');
    }
    return webhook;
  }

  async create(dto: CreateWebhookDto, userId: string): Promise<Webhook> {
    return this.webhookRepo.save({
      ...dto,
      userId,
      secret: this.generateSecret(),
    });
  }

  async update(
    id: string,
    dto: UpdateWebhookDto,
    userId: string,
  ): Promise<Webhook> {
    const webhook = await this.findOneForUser(id, userId);
    Object.assign(webhook, dto);
    return this.webhookRepo.save(webhook);
  }

  async rotateSecret(id: string, userId: string): Promise<Webhook> {
    const webhook = await this.findOneForUser(id, userId);
    webhook.secret = this.generateSecret();
    return this.webhookRepo.save(webhook);
  }

  async remove(id: string, userId: string): Promise<{ id: string }> {
    const webhook = await this.findOneForUser(id, userId);
    await this.webhookRepo.remove(webhook);
    return { id };
  }

  private generateSecret(): string {
    return `whsec_${randomBytes(24).toString('hex')}`;
  }
}
