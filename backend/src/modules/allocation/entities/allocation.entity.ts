import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { Project } from '../../project/entities/project.entity';

/**
 * Entity representing project resource allocations.
 * Maps Users to Projects with utilization percentage thresholds.
 */
@Entity('allocations')
export class Allocation {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @ManyToOne(() => User, (user) => user.allocations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'bigint', name: 'project_id' })
  project_id: number;

  @ManyToOne(() => Project, (project) => project.allocations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ name: 'utilization_pct', type: 'decimal', precision: 5, scale: 2 })
  utilization_pct: number;

  @Column({ type: 'timestamp', name: 'from_date' })
  from_date: Date;

  @Column({ type: 'timestamp', name: 'to_date' })
  to_date: Date;
}
