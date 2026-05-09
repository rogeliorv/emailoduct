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
  type CreateWebhookDto,
  createWebhookSchema,
  type UpdateWebhookDto,
  updateWebhookSchema,
  type WebhookResponse,
} from '@repo/shared';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { getOrCreateUser } from '../auth/current-user.helper';
import { User } from '../entities/user.entity';
import { Webhook } from '../entities/webhook.entity';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import { WebhooksService } from './webhooks.service';

function toResponse(w: Webhook, includeSecret = false): WebhookResponse {
  return {
    id: w.id,
    name: w.name,
    url: w.url,
    ...(includeSecret ? { secret: w.secret } : {}),
    createdAt: w.createdAt.toISOString(),
  };
}

@ApiTags('webhooks')
@ApiBearerAuth()
@Controller('webhooks')
@UseGuards(ClerkAuthGuard)
export class WebhooksController {
  constructor(
    private readonly webhooksService: WebhooksService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List webhooks' })
  async findAll(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<WebhookResponse[]>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const webhooks = await this.webhooksService.findAllForUser(user.id);
    return {
      success: true,
      message: 'Webhooks fetched',
      data: webhooks.map((w) => toResponse(w)),
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create webhook (returns secret once)' })
  async create(
    @Body(new ZodValidationPipe(createWebhookSchema)) dto: CreateWebhookDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<WebhookResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const webhook = await this.webhooksService.create(dto, user.id);
    return {
      success: true,
      message: 'Webhook created',
      data: toResponse(webhook, true),
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update webhook' })
  async update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateWebhookSchema)) dto: UpdateWebhookDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<WebhookResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const webhook = await this.webhooksService.update(id, dto, user.id);
    return {
      success: true,
      message: 'Webhook updated',
      data: toResponse(webhook),
    };
  }

  @Post(':id/rotate-secret')
  @ApiOperation({ summary: 'Rotate webhook signing secret' })
  async rotate(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<WebhookResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const webhook = await this.webhooksService.rotateSecret(id, user.id);
    return {
      success: true,
      message: 'Secret rotated',
      data: toResponse(webhook, true),
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete webhook' })
  async remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<{ id: string }>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const data = await this.webhooksService.remove(id, user.id);
    return { success: true, message: 'Webhook deleted', data };
  }
}
