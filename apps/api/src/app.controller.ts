import { DataSource } from 'typeorm';
import {
  Controller,
  Get,
  HttpCode,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { InjectDataSource } from '@nestjs/typeorm';

import type { ApiResponse } from '@repo/shared';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  // Liveness/readiness probes (k8s, Vercel, Railway) hit this every few seconds.
  // The global ThrottlerGuard would otherwise rate-limit them.
  @SkipThrottle()
  @Get('health')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Health check (verifies DB connectivity with SELECT 1)',
  })
  async getHealth(): Promise<
    ApiResponse<{ status: string; database: string }>
  > {
    try {
      await this.dataSource.query('SELECT 1');
      return {
        success: true,
        message: 'OK',
        data: { status: 'healthy', database: 'up' },
      };
    } catch {
      throw new ServiceUnavailableException({
        success: false,
        message: 'Database unavailable',
        data: { status: 'unhealthy', database: 'down' },
      });
    }
  }
}
