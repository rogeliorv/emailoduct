import { Repository } from 'typeorm';
import { Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';

import type { ApiResponse, DeliveryResponse } from '@repo/shared';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { getOrCreateUser } from '../auth/current-user.helper';
import { User } from '../entities/user.entity';
import { Webhook } from '../entities/webhook.entity';
import { DeliveriesService } from './deliveries.service';

@ApiTags('deliveries')
@ApiBearerAuth()
@Controller()
@UseGuards(ClerkAuthGuard)
export class DeliveriesController {
  constructor(
    private readonly deliveriesService: DeliveriesService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Webhook)
    private readonly webhookRepo: Repository<Webhook>,
  ) {}

  @Get('webhooks/:id/deliveries')
  @ApiOperation({ summary: 'List deliveries for a webhook' })
  async listForWebhook(
    @Param('id') webhookId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<DeliveryResponse[]>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const data = await this.deliveriesService.listForWebhook(
      webhookId,
      user.id,
    );
    return { success: true, message: 'Deliveries fetched', data };
  }

  @Post('deliveries/:id/replay')
  @ApiOperation({ summary: 'Replay a delivery' })
  async replay(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<{ id: string; status: string }>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const delivery = await this.deliveriesService.replay(id, user.id);
    return {
      success: true,
      message: 'Delivery replay queued',
      data: { id: delivery.id, status: delivery.status },
    };
  }
}
