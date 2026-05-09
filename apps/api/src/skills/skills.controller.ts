import { Repository } from 'typeorm';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type ApiResponse,
  type CreateSkillDto,
  createSkillSchema,
  type SkillResponse,
  type UpdateSkillDto,
  updateSkillSchema,
} from '@repo/shared';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { getOrCreateUser } from '../auth/current-user.helper';
import { Skill } from '../entities/skill.entity';
import { User } from '../entities/user.entity';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import { SkillsService } from './skills.service';

function toResponse(s: Skill): SkillResponse {
  return {
    id: s.id,
    name: s.name,
    description: s.description ?? '',
    prompt: s.prompt,
    isLibrary: s.isLibrary,
    librarySlug: s.librarySlug,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

@ApiTags('skills')
@ApiBearerAuth()
@Controller('skills')
@UseGuards(ClerkAuthGuard)
export class SkillsController {
  constructor(
    private readonly skillsService: SkillsService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List skills (workspace + library)' })
  async findAll(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<SkillResponse[]>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const skills = await this.skillsService.findAllForUser(user.id);
    return {
      success: true,
      message: 'Skills fetched',
      data: skills.map(toResponse),
    };
  }

  @Get('library')
  @ApiOperation({ summary: 'List library (built-in) skills' })
  async findLibrary(): Promise<ApiResponse<SkillResponse[]>> {
    const skills = await this.skillsService.findLibrary();
    return {
      success: true,
      message: 'Library fetched',
      data: skills.map(toResponse),
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get skill by ID' })
  async findOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<SkillResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const skill = await this.skillsService.findOneAccessible(id, user.id);
    return { success: true, message: 'Skill fetched', data: toResponse(skill) };
  }

  @Post()
  @ApiOperation({ summary: 'Create a custom skill' })
  async create(
    @Body(new ZodValidationPipe(createSkillSchema)) dto: CreateSkillDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<SkillResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const skill = await this.skillsService.create(dto, user.id);
    return { success: true, message: 'Skill created', data: toResponse(skill) };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a custom skill' })
  async update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSkillSchema)) dto: UpdateSkillDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<SkillResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const skill = await this.skillsService.update(id, dto, user.id);
    return { success: true, message: 'Skill updated', data: toResponse(skill) };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a custom skill' })
  async remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<{ id: string }>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const data = await this.skillsService.remove(id, user.id);
    return { success: true, message: 'Skill deleted', data };
  }
}
