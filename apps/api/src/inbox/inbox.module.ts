import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { ClaudeModule } from '../claude/claude.module';
import { DeliveriesModule } from '../deliveries/deliveries.module';
import { EndpointsModule } from '../endpoints/endpoints.module';
import { Email } from '../entities/email.entity';
import { Endpoint } from '../entities/endpoint.entity';
import { Extraction } from '../entities/extraction.entity';
import { Skill } from '../entities/skill.entity';
import { User } from '../entities/user.entity';
import { InboxController } from './inbox.controller';
import { InboxService } from './inbox.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Email, Extraction, Endpoint, Skill, User]),
    AuthModule,
    ClaudeModule,
    DeliveriesModule,
    EndpointsModule,
  ],
  controllers: [InboxController],
  providers: [InboxService],
  exports: [InboxService],
})
export class InboxModule {}
