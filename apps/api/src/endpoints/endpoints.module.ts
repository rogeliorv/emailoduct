import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { Endpoint } from '../entities/endpoint.entity';
import { Skill } from '../entities/skill.entity';
import { User } from '../entities/user.entity';
import { Webhook } from '../entities/webhook.entity';
import { EndpointsController } from './endpoints.controller';
import { EndpointsService } from './endpoints.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Endpoint, Skill, Webhook, User]),
    AuthModule,
  ],
  controllers: [EndpointsController],
  providers: [EndpointsService],
  exports: [EndpointsService],
})
export class EndpointsModule {}
