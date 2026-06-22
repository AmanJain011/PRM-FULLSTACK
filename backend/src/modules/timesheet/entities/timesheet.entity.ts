import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Unique,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { TimesheetEntry } from './timesheet-entry.entity';

export enum TimesheetStatus {
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  MISSED = 'MISSED',
}

/**
 * Entity representing weekly timesheets.
 * Submitted by Users, containing multiple TimesheetEntry records.
 */
@Entity('timesheets')
@Unique(['user_id', 'week_start'])
export class Timesheet {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @ManyToOne(() => User, (user) => user.timesheets, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'timestamp', name: 'week_start' })
  week_start: Date;

  @Column({
    type: 'decimal',
    name: 'total_hours',
    precision: 5,
    scale: 2,
    default: 0.0,
  })
  total_hours: number;

  @Column({
    type: 'varchar',
    default: TimesheetStatus.SUBMITTED,
  })
  status: TimesheetStatus;

  @OneToMany(() => TimesheetEntry, (entry) => entry.timesheet, { cascade: true })
  entries: TimesheetEntry[];
}
