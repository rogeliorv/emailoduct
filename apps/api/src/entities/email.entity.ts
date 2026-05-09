import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import type { AttachmentMeta } from '@repo/shared';

import { Endpoint } from './endpoint.entity';
import { Extraction } from './extraction.entity';

@Entity()
@Index(['endpointId'])
export class Email {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  endpointId!: string;

  @Column({ type: 'varchar', nullable: true })
  messageId!: string | null;

  @Column()
  fromAddr!: string;

  @Column()
  toAddr!: string;

  @Column({ type: 'varchar', default: '' })
  subject!: string;

  @Column({ type: 'text', default: '' })
  text!: string;

  @Column({ type: 'text', nullable: true })
  html!: string | null;

  @Column({ type: 'simple-json', default: '[]' })
  attachments!: AttachmentMeta[];

  @Column({ type: 'simple-json', default: '{}' })
  headers!: Record<string, string>;

  @CreateDateColumn()
  receivedAt!: Date;

  @ManyToOne(() => Endpoint, { onDelete: 'CASCADE' })
  endpoint?: Endpoint;

  @OneToMany(() => Extraction, (e) => e.email)
  extractions!: Extraction[];
}
