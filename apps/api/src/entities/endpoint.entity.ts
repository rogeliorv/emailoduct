import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Skill } from './skill.entity';
import { User } from './user.entity';
import { Webhook } from './webhook.entity';

@Entity()
@Index(['userId', 'prefix'], { unique: true })
export class Endpoint {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @Column()
  prefix!: string;

  @Column({ type: 'varchar', nullable: true })
  webhookId!: string | null;

  @Column({ default: true })
  active!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user?: User;

  @ManyToOne(() => Webhook, { nullable: true, onDelete: 'SET NULL' })
  webhook?: Webhook | null;

  @ManyToMany(() => Skill)
  @JoinTable({
    name: 'endpoint_skill',
    joinColumn: { name: 'endpointId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'skillId', referencedColumnName: 'id' },
  })
  skills!: Skill[];
}
