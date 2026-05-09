import { In, IsNull, Repository } from 'typeorm';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import type { CreateEndpointDto, UpdateEndpointDto } from '@repo/shared';

import { Endpoint } from '../entities/endpoint.entity';
import { Skill } from '../entities/skill.entity';
import { Webhook } from '../entities/webhook.entity';
import env from '../env';

@Injectable()
export class EndpointsService {
  constructor(
    @InjectRepository(Endpoint)
    private readonly endpointRepo: Repository<Endpoint>,
    @InjectRepository(Skill) private readonly skillRepo: Repository<Skill>,
    @InjectRepository(Webhook)
    private readonly webhookRepo: Repository<Webhook>,
  ) {}

  buildAddress(prefix: string): string {
    return `${prefix}@${env.INBOUND_DOMAIN}`;
  }

  async findAllForUser(userId: string): Promise<Endpoint[]> {
    return this.endpointRepo.find({
      where: { userId },
      relations: { skills: true, webhook: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOneForUser(id: string, userId: string): Promise<Endpoint> {
    const endpoint = await this.endpointRepo.findOne({
      where: { id },
      relations: { skills: true, webhook: true },
    });
    if (!endpoint) throw new NotFoundException(`Endpoint ${id} not found`);
    if (endpoint.userId !== userId) {
      throw new ForbiddenException('You do not own this endpoint');
    }
    return endpoint;
  }

  async findByAddress(toAddr: string): Promise<Endpoint | null> {
    const cleaned = toAddr.toLowerCase().trim();
    const at = cleaned.indexOf('@');
    if (at < 0) return null;
    const prefix = cleaned.slice(0, at);
    const domain = cleaned.slice(at + 1);
    if (domain !== env.INBOUND_DOMAIN.toLowerCase()) return null;
    return this.endpointRepo.findOne({
      where: { prefix },
      relations: { skills: true, webhook: true },
    });
  }

  async create(dto: CreateEndpointDto, userId: string): Promise<Endpoint> {
    // Verify all referenced skills exist and are accessible (workspace or library).
    const skills = await this.skillRepo.find({
      where: [
        { id: In(dto.skillIds), userId },
        { id: In(dto.skillIds), isLibrary: true, userId: IsNull() },
      ],
    });
    if (skills.length !== dto.skillIds.length) {
      throw new BadRequestException('One or more skill IDs are invalid');
    }

    if (dto.webhookId) {
      const wh = await this.webhookRepo.findOneBy({ id: dto.webhookId });
      if (!wh || wh.userId !== userId) {
        throw new BadRequestException('Invalid webhook');
      }
    }

    // Address uniqueness scoped per user (matches the unique index on the table).
    const existing = await this.endpointRepo.findOneBy({
      userId,
      prefix: dto.prefix,
    });
    if (existing) {
      throw new ConflictException(
        `Address ${this.buildAddress(dto.prefix)} is already in use`,
      );
    }

    const endpoint = this.endpointRepo.create({
      userId,
      prefix: dto.prefix,
      webhookId: dto.webhookId ?? null,
      skills,
    });
    return this.endpointRepo.save(endpoint);
  }

  async update(
    id: string,
    dto: UpdateEndpointDto,
    userId: string,
  ): Promise<Endpoint> {
    const endpoint = await this.findOneForUser(id, userId);

    if (dto.skillIds) {
      const skills = await this.skillRepo.find({
        where: [
          { id: In(dto.skillIds), userId },
          { id: In(dto.skillIds), isLibrary: true, userId: IsNull() },
        ],
      });
      if (skills.length !== dto.skillIds.length) {
        throw new BadRequestException('One or more skill IDs are invalid');
      }
      endpoint.skills = skills;
    }

    if (dto.webhookId !== undefined) {
      if (dto.webhookId === null) {
        endpoint.webhookId = null;
        endpoint.webhook = null;
      } else {
        const wh = await this.webhookRepo.findOneBy({ id: dto.webhookId });
        if (!wh || wh.userId !== userId) {
          throw new BadRequestException('Invalid webhook');
        }
        endpoint.webhookId = wh.id;
      }
    }

    if (dto.active !== undefined) endpoint.active = dto.active;

    return this.endpointRepo.save(endpoint);
  }

  async remove(id: string, userId: string): Promise<{ id: string }> {
    const endpoint = await this.findOneForUser(id, userId);
    await this.endpointRepo.remove(endpoint);
    return { id };
  }
}
