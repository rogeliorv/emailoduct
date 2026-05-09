import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Email } from './email.entity';
import { Skill } from './skill.entity';

@Entity()
@Index(['emailId'])
export class Extraction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  emailId!: string;

  @Column()
  skillId!: string;

  @Column({ default: 'pending' })
  status!: 'pending' | 'ok' | 'llm_error' | 'parse_error';

  @Column({ type: 'simple-json', nullable: true })
  output!: unknown;

  @Column({ type: 'varchar', nullable: true })
  model!: string | null;

  @Column({ type: 'integer', nullable: true })
  tokensIn!: number | null;

  @Column({ type: 'integer', nullable: true })
  tokensOut!: number | null;

  @Column({ type: 'integer', nullable: true })
  costCents!: number | null;

  @Column({ type: 'integer', nullable: true })
  durationMs!: number | null;

  @Column({ type: 'text', nullable: true })
  error!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Email, (e) => e.extractions, { onDelete: 'CASCADE' })
  email?: Email;

  @ManyToOne(() => Skill, { onDelete: 'CASCADE' })
  skill?: Skill;
}
