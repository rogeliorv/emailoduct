import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from './user.entity';

// Skills are either library (no user, isLibrary=true) or workspace-owned.
@Entity()
@Index(['userId'])
export class Skill {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', nullable: true })
  userId!: string | null;

  @Column()
  name!: string;

  @Column({ type: 'varchar', default: '' })
  description!: string;

  @Column('text')
  prompt!: string;

  @Column({ default: false })
  isLibrary!: boolean;

  @Column({ type: 'varchar', nullable: true, unique: false })
  librarySlug!: string | null;

  @Column({ default: 1 })
  version!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
  user?: User;
}
