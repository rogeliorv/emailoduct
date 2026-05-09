import { Module } from '@nestjs/common';

import { ClerkAuthGuard } from './clerk-auth.guard';
import { InboundAuthGuard } from './inbound-auth.guard';

@Module({
  providers: [ClerkAuthGuard, InboundAuthGuard],
  exports: [ClerkAuthGuard, InboundAuthGuard],
})
export class AuthModule {}
