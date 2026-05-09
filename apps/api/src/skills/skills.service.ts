import { IsNull, Repository } from 'typeorm';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import type { CreateSkillDto, UpdateSkillDto } from '@repo/shared';

import { Skill } from '../entities/skill.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class SkillsService {
  constructor(
    @InjectRepository(Skill) private readonly skillRepo: Repository<Skill>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  async findAllForUser(userId: string): Promise<Skill[]> {
    return this.skillRepo.find({
      where: [{ userId }, { isLibrary: true, userId: IsNull() }],
      order: { isLibrary: 'ASC', createdAt: 'DESC' },
    });
  }

  async findLibrary(): Promise<Skill[]> {
    return this.skillRepo.find({
      where: { isLibrary: true },
      order: { name: 'ASC' },
    });
  }

  async findOneAccessible(id: string, userId: string): Promise<Skill> {
    const skill = await this.skillRepo.findOneBy({ id });
    if (!skill) throw new NotFoundException(`Skill ${id} not found`);
    if (!skill.isLibrary && skill.userId !== userId) {
      throw new ForbiddenException('You do not own this skill');
    }
    return skill;
  }

  async create(dto: CreateSkillDto, userId: string): Promise<Skill> {
    return this.skillRepo.save({
      ...dto,
      userId,
      isLibrary: false,
      librarySlug: null,
      version: 1,
    });
  }

  async update(
    id: string,
    dto: UpdateSkillDto,
    userId: string,
  ): Promise<Skill> {
    const skill = await this.skillRepo.findOneBy({ id });
    if (!skill) throw new NotFoundException(`Skill ${id} not found`);
    if (skill.isLibrary) {
      throw new ForbiddenException('Library skills cannot be edited');
    }
    if (skill.userId !== userId) {
      throw new ForbiddenException('You do not own this skill');
    }
    Object.assign(skill, dto);
    skill.version = (skill.version ?? 1) + 1;
    return this.skillRepo.save(skill);
  }

  async remove(id: string, userId: string): Promise<{ id: string }> {
    const skill = await this.skillRepo.findOneBy({ id });
    if (!skill) throw new NotFoundException(`Skill ${id} not found`);
    if (skill.isLibrary) {
      throw new ForbiddenException('Library skills cannot be deleted');
    }
    if (skill.userId !== userId) {
      throw new ForbiddenException('You do not own this skill');
    }
    await this.skillRepo.remove(skill);
    return { id };
  }

  // Used by inbound + sync-test where we need the prompt only.
  async getPromptForExtraction(
    id: string,
  ): Promise<{ id: string; name: string; prompt: string } | null> {
    const skill = await this.skillRepo.findOneBy({ id });
    if (!skill) return null;
    return { id: skill.id, name: skill.name, prompt: skill.prompt };
  }
}
