import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { Delivery } from '../entities/delivery.entity';
import { Email } from '../entities/email.entity';
import { Endpoint } from '../entities/endpoint.entity';
import { Extraction } from '../entities/extraction.entity';
import { Skill } from '../entities/skill.entity';
import { User } from '../entities/user.entity';
import { Webhook } from '../entities/webhook.entity';
import { DeliveriesController } from './deliveries.controller';
import { DeliveriesService } from './deliveries.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Delivery,
      Webhook,
      Extraction,
      Email,
      Endpoint,
      Skill,
      User,
    ]),
    AuthModule,
  ],
  controllers: [DeliveriesController],
  providers: [DeliveriesService],
  exports: [DeliveriesService],
})
export class DeliveriesModule {}
