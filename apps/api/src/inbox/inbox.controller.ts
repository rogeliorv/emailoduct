import { Repository } from 'typeorm';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type ApiResponse,
  type EmailResponse,
  type InboundEmailDto,
  inboundEmailSchema,
  type SyncExtractDto,
  type SyncExtractResponse,
  syncExtractSchema,
} from '@repo/shared';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { getOrCreateUser } from '../auth/current-user.helper';
import { InboundAuthGuard } from '../auth/inbound-auth.guard';
import { ClaudeService } from '../claude/claude.service';
import { EndpointsService } from '../endpoints/endpoints.service';
import { Skill } from '../entities/skill.entity';
import { User } from '../entities/user.entity';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import { InboxService } from './inbox.service';

@ApiTags('inbox')
@Controller()
export class InboxController {
  constructor(
    private readonly inboxService: InboxService,
    private readonly endpointsService: EndpointsService,
    private readonly claudeService: ClaudeService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Skill) private readonly skillRepo: Repository<Skill>,
  ) {}

  @Get('emails')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List recent emails' })
  @UseGuards(ClerkAuthGuard)
  async list(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<EmailResponse[]>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const emails = await this.inboxService.findAllForUser(user.id);
    return { success: true, message: 'Emails fetched', data: emails };
  }

  @Get('emails/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get email with extractions' })
  @UseGuards(ClerkAuthGuard)
  async getOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<EmailResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const email = await this.inboxService.findOne(id, user.id);
    return { success: true, message: 'Email fetched', data: email };
  }

  @Post('emails/:id/reprocess')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Re-run skills on this email' })
  @UseGuards(ClerkAuthGuard)
  async reprocess(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<EmailResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const email = await this.inboxService.reprocess(id, user.id);
    return { success: true, message: 'Email reprocessed', data: email };
  }

  /**
   * Inbound webhook entry point. In production this is hit by the MX worker
   * (Cloudflare Email Routing or equivalent). In MVP it is also used by the
   * dashboard's inbound simulator to inject test emails.
   *
   * Authentication: open in dev (Clerk dev bypass + simulator), and gated by
   * the INBOUND_SHARED_SECRET in production. Resolution:
   *   - If `Authorization: Bearer <INBOUND_SHARED_SECRET>` is set: authorized.
   *   - Else falls back to ClerkAuthGuard semantics so the simulator works
   *     for signed-in dashboard users.
   */
  @Post('inbound')
  @ApiOperation({ summary: 'Receive an inbound email' })
  @UseGuards(InboundAuthGuard)
  async inbound(
    @Body(new ZodValidationPipe(inboundEmailSchema)) dto: InboundEmailDto,
  ): Promise<ApiResponse<{ emailId: string; endpointId: string }>> {
    const endpoint = await this.endpointsService.findByAddress(dto.to);
    if (!endpoint) {
      throw new NotFoundException(
        `No endpoint found for address ${dto.to}. Create one in the dashboard.`,
      );
    }
    if (!endpoint.active) {
      throw new BadRequestException(`Endpoint ${endpoint.prefix} is inactive`);
    }
    const result = await this.inboxService.ingestForEndpoint(endpoint, dto);
    return {
      success: true,
      message: 'Email accepted',
      data: { emailId: result.emailId, endpointId: endpoint.id },
    };
  }

  /**
   * Sync test endpoint - run a skill against a sample email without persisting.
   */
  @Post('extract')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sync test: run a skill on a sample email' })
  @UseGuards(ClerkAuthGuard)
  async extract(
    @Body(new ZodValidationPipe(syncExtractSchema)) dto: SyncExtractDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<SyncExtractResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );

    const skill = await this.skillRepo.findOneBy({ id: dto.skillId });
    if (!skill) throw new NotFoundException(`Skill ${dto.skillId} not found`);
    if (!skill.isLibrary && skill.userId !== user.id) {
      throw new BadRequestException('You do not own this skill');
    }

    const result = await this.claudeService.extract({
      prompt: skill.prompt,
      email: dto.email,
    });

    return {
      success: true,
      message: 'Extraction complete',
      data: {
        status: result.status,
        output: result.output,
        model: result.model,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        costCents: result.costCents,
        durationMs: result.durationMs,
        error: result.error,
      },
    };
  }
}
