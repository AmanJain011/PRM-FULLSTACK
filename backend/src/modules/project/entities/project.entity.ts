import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { Milestone } from './milestone.entity';
import { Allocation } from '../../allocation/entities/allocation.entity';
import { TimesheetEntry } from '../../timesheet/entities/timesheet-entry.entity';
import { ProjectMember } from './project-member.entity';

export enum ProjectStatus {
  PLANNED = 'PLANNED',
  ACTIVE = 'ACTIVE',
  ON_HOLD = 'ON_HOLD',
  COMPLETED = 'COMPLETED',
}

/**
 * Entity representing a Project in the PRM system.
 * Governs milestones, allocations, timesheets, and assignments.
 */
@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'timestamp' })
  start_date: Date;

  @Column({ type: 'timestamp', nullable: true })
  end_date: Date | null;

  @Column({
    type: 'varchar',
    default: ProjectStatus.PLANNED,
  })
  status: ProjectStatus;

  @Column({ name: 'health_status', type: 'varchar', default: 'Green (ON_TRACK)' })
  health_status: string;

  @Column({ name: 'manager_user_id', type: 'bigint', nullable: true })
  manager_user_id: number | null;

  @ManyToOne(() => User, (user) => user.managed_projects, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'manager_user_id' })
  manager: User | null;

  @OneToMany(() => Milestone, (milestone) => milestone.project, { cascade: true })
  milestones: Milestone[];

  @OneToMany(() => Allocation, (allocation) => allocation.project, { cascade: true })
  allocations: Allocation[];

  @OneToMany(() => TimesheetEntry, (entry) => entry.project)
  timesheet_entries: TimesheetEntry[];

  @OneToMany(() => ProjectMember, (member) => member.project, { cascade: true })
  project_members: ProjectMember[];
}
