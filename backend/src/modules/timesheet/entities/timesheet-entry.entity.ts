import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Timesheet } from './timesheet.entity';
import { Project } from '../../project/entities/project.entity';
import { EntryActivityTag } from './entry-activity-tag.entity';

/**
 * Entity representing entries inside a Timesheet.
 * Records hours worked on a specific Project with a description.
 */
@Entity('timesheet_entries')
export class TimesheetEntry {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint', name: 'timesheet_id' })
  timesheet_id: number;

  @ManyToOne(() => Timesheet, (timesheet) => timesheet.entries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'timesheet_id' })
  timesheet: Timesheet;

  @Column({ type: 'bigint', name: 'project_id' })
  project_id: number;

  @ManyToOne(() => Project, (project) => project.timesheet_entries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  hours: number;

  @Column({ type: 'text', nullable: true })
  description: string;

  @OneToMany(() => EntryActivityTag, (tag) => tag.entry, { cascade: true })
  entry_activity_tags: EntryActivityTag[];
}
