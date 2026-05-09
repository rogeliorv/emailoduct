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
  type CreateEndpointDto,
  createEndpointSchema,
  type EndpointResponse,
  type UpdateEndpointDto,
  updateEndpointSchema,
} from '@repo/shared';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { getOrCreateUser } from '../auth/current-user.helper';
import { Endpoint } from '../entities/endpoint.entity';
import { User } from '../entities/user.entity';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import { EndpointsService } from './endpoints.service';

@ApiTags('endpoints')
@ApiBearerAuth()
@Controller('endpoints')
@UseGuards(ClerkAuthGuard)
export class EndpointsController {
  constructor(
    private readonly endpointsService: EndpointsService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  private toResponse = (e: Endpoint): EndpointResponse => ({
    id: e.id,
    prefix: e.prefix,
    address: this.endpointsService.buildAddress(e.prefix),
    active: e.active,
    webhookId: e.webhookId,
    skillIds: (e.skills ?? []).map((s) => s.id),
    createdAt: e.createdAt.toISOString(),
  });

  @Get()
  @ApiOperation({ summary: 'List endpoints' })
  async findAll(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<EndpointResponse[]>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const endpoints = await this.endpointsService.findAllForUser(user.id);
    return {
      success: true,
      message: 'Endpoints fetched',
      data: endpoints.map(this.toResponse),
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get endpoint by ID' })
  async findOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<EndpointResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const endpoint = await this.endpointsService.findOneForUser(id, user.id);
    return {
      success: true,
      message: 'Endpoint fetched',
      data: this.toResponse(endpoint),
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create endpoint' })
  async create(
    @Body(new ZodValidationPipe(createEndpointSchema)) dto: CreateEndpointDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<EndpointResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const endpoint = await this.endpointsService.create(dto, user.id);
    return {
      success: true,
      message: 'Endpoint created',
      data: this.toResponse(endpoint),
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update endpoint' })
  async update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateEndpointSchema)) dto: UpdateEndpointDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<EndpointResponse>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const endpoint = await this.endpointsService.update(id, dto, user.id);
    return {
      success: true,
      message: 'Endpoint updated',
      data: this.toResponse(endpoint),
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete endpoint' })
  async remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<{ id: string }>> {
    const user = await getOrCreateUser(
      this.userRepo,
      req.auth?.sub as string | undefined,
    );
    const data = await this.endpointsService.remove(id, user.id);
    return { success: true, message: 'Endpoint deleted', data };
  }
}
