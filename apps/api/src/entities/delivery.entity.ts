import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Extraction } from './extraction.entity';
import { Webhook } from './webhook.entity';

@Entity()
@Index(['webhookId'])
@Index(['extractionId'])
export class Delivery {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  extractionId!: string;

  @Column()
  webhookId!: string;

  @Column({ default: 0 })
  attempt!: number;

  @Column({ default: 'pending' })
  status!: 'pending' | 'success' | 'failed' | 'dead_letter';

  @Column({ type: 'integer', nullable: true })
  statusCode!: number | null;

  @Column({ type: 'text', nullable: true })
  responseBody!: string | null;

  @Column({ type: 'datetime', nullable: true })
  sentAt!: Date | null;

  @Column({ type: 'datetime', nullable: true })
  nextRetryAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Extraction, { onDelete: 'CASCADE' })
  extraction?: Extraction;

  @ManyToOne(() => Webhook, { onDelete: 'CASCADE' })
  webhook?: Webhook;
}
