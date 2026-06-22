import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Project } from './project.entity';

export enum MilestoneStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

/**
 * Entity representing milestones in a Project.
 * Includes story points tracking.
 */
@Entity('milestones')
export class Milestone {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint', name: 'project_id' })
  project_id: number;

  @ManyToOne(() => Project, (project) => project.milestones, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column()
  title: string;

  @Column({ name: 'story_points', type: 'integer', default: 0 })
  story_points: number;

  @Column({ type: 'timestamp', name: 'due_date' })
  due_date: Date;

  @Column({
    type: 'varchar',
    default: MilestoneStatus.NOT_STARTED,
  })
  status: MilestoneStatus;
}
