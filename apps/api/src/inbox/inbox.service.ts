import { Repository } from 'typeorm';
import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import type { EmailResponse, ExtractionResponse } from '@repo/shared';

import { ClaudeService } from '../claude/claude.service';
import { DeliveriesService } from '../deliveries/deliveries.service';
import { Email } from '../entities/email.entity';
import { Endpoint } from '../entities/endpoint.entity';
import { Extraction } from '../entities/extraction.entity';
import { Skill } from '../entities/skill.entity';

@Injectable()
export class InboxService {
  private readonly logger = new Logger(InboxService.name);

  constructor(
    @InjectRepository(Email) private readonly emailRepo: Repository<Email>,
    @InjectRepository(Extraction)
    private readonly extractionRepo: Repository<Extraction>,
    @InjectRepository(Endpoint)
    private readonly endpointRepo: Repository<Endpoint>,
    @InjectRepository(Skill) private readonly skillRepo: Repository<Skill>,
    private readonly claudeService: ClaudeService,
    private readonly deliveriesService: DeliveriesService,
  ) {}

  async findAllForUser(userId: string): Promise<EmailResponse[]> {
    const endpoints = await this.endpointRepo.find({ where: { userId } });
    const endpointIds = endpoints.map((e) => e.id);
    if (endpointIds.length === 0) return [];

    const emails = await this.emailRepo
      .createQueryBuilder('email')
      .where('email.endpointId IN (:...ids)', { ids: endpointIds })
      .orderBy('email.receivedAt', 'DESC')
      .take(100)
      .getMany();

    return Promise.all(emails.map((e) => this.toResponse(e)));
  }

  async findOne(id: string, userId: string): Promise<EmailResponse> {
    const email = await this.emailRepo.findOneBy({ id });
    if (!email) throw new NotFoundException(`Email ${id} not found`);
    const endpoint = await this.endpointRepo.findOneBy({
      id: email.endpointId,
    });
    if (!endpoint || endpoint.userId !== userId) {
      throw new ForbiddenException('You do not own this email');
    }
    return this.toResponse(email);
  }

  async reprocess(id: string, userId: string): Promise<EmailResponse> {
    const email = await this.emailRepo.findOneBy({ id });
    if (!email) throw new NotFoundException(`Email ${id} not found`);
    const endpoint = await this.endpointRepo.findOne({
      where: { id: email.endpointId },
      relations: { skills: true, webhook: true },
    });
    if (!endpoint || endpoint.userId !== userId) {
      throw new ForbiddenException('You do not own this email');
    }

    // Drop existing extractions, re-run.
    await this.extractionRepo.delete({ emailId: email.id });
    await this.runSkillsForEmail(email, endpoint);
    return this.toResponse(email);
  }

  /**
   * Inbound entry point. Resolves the address to an endpoint, persists the email,
   * fans out skills, and (best-effort) kicks off webhook delivery for each.
   */
  async ingestForEndpoint(
    endpoint: Endpoint,
    raw: {
      from: string;
      to: string;
      subject: string;
      text: string;
      html?: string | null;
      attachments?: { filename: string; contentType: string; size: number }[];
      messageId?: string | null;
    },
  ): Promise<{ emailId: string }> {
    if (raw.messageId) {
      const existing = await this.emailRepo.findOneBy({
        endpointId: endpoint.id,
        messageId: raw.messageId,
      });
      if (existing) {
        return { emailId: existing.id };
      }
    }

    const email = await this.emailRepo.save({
      endpointId: endpoint.id,
      messageId: raw.messageId ?? null,
      fromAddr: raw.from,
      toAddr: raw.to,
      subject: raw.subject,
      text: raw.text,
      html: raw.html ?? null,
      attachments: raw.attachments ?? [],
      headers: {},
    });

    await this.runSkillsForEmail(email, endpoint);
    return { emailId: email.id };
  }

  private async runSkillsForEmail(
    email: Email,
    endpoint: Endpoint,
  ): Promise<void> {
    const skills = endpoint.skills ?? [];
    if (skills.length === 0) {
      this.logger.warn(`Endpoint ${endpoint.id} has no skills configured`);
      return;
    }

    await Promise.all(
      skills.map(async (skill) => {
        const result = await this.claudeService.extract({
          prompt: skill.prompt,
          email: {
            subject: email.subject,
            text: email.text,
            html: email.html,
            fromAddr: email.fromAddr,
          },
        });

        const extraction = await this.extractionRepo.save({
          emailId: email.id,
          skillId: skill.id,
          status: result.status,
          output: result.output,
          model: result.model,
          tokensIn: result.tokensIn,
          tokensOut: result.tokensOut,
          costCents: result.costCents,
          durationMs: result.durationMs,
          error: result.error,
        });

        if (endpoint.webhookId) {
          await this.deliveriesService.enqueue(
            extraction.id,
            endpoint.webhookId,
          );
        }
      }),
    );
  }

  private async toResponse(email: Email): Promise<EmailResponse> {
    const extractions = await this.extractionRepo.find({
      where: { emailId: email.id },
      order: { createdAt: 'ASC' },
    });
    const skillIds = Array.from(new Set(extractions.map((e) => e.skillId)));
    const skills =
      skillIds.length > 0
        ? await this.skillRepo
            .createQueryBuilder('s')
            .where('s.id IN (:...ids)', { ids: skillIds })
            .getMany()
        : [];
    const skillMap = new Map(skills.map((s) => [s.id, s.name] as const));

    const extractionsResponse: ExtractionResponse[] = extractions.map((e) => ({
      id: e.id,
      skillId: e.skillId,
      skillName: skillMap.get(e.skillId) ?? '(deleted skill)',
      status: e.status === 'pending' ? 'ok' : e.status,
      output: e.output,
      model: e.model,
      tokensIn: e.tokensIn,
      tokensOut: e.tokensOut,
      costCents: e.costCents,
      error: e.error,
      durationMs: e.durationMs,
      createdAt: e.createdAt.toISOString(),
    }));

    return {
      id: email.id,
      endpointId: email.endpointId,
      fromAddr: email.fromAddr,
      toAddr: email.toAddr,
      subject: email.subject,
      text: email.text,
      html: email.html,
      attachments: email.attachments ?? [],
      receivedAt: email.receivedAt.toISOString(),
      extractions: extractionsResponse,
    };
  }
}
