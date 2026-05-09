import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { ClaudeModule } from './claude/claude.module';
import { dbConfig } from './data-source';
import { DeliveriesModule } from './deliveries/deliveries.module';
import { EndpointsModule } from './endpoints/endpoints.module';
import { InboxModule } from './inbox/inbox.module';
import { SkillsModule } from './skills/skills.module';
import { WebhooksModule } from './webhooks/webhooks.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(dbConfig),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 200 }]),
    ClaudeModule,
    SkillsModule,
    WebhooksModule,
    EndpointsModule,
    DeliveriesModule,
    InboxModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
