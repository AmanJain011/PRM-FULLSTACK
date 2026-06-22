import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TimesheetEntry } from './timesheet-entry.entity';
import { ActivityTag } from './activity-tag.entity';

/**
 * Junction entity mapping TimesheetEntry to ActivityTag.
 */
@Entity('entry_activity_tags')
export class EntryActivityTag {
  @PrimaryColumn({ type: 'bigint', name: 'entry_id' })
  entry_id: number;

  @PrimaryColumn({ type: 'bigint', name: 'activity_tag_id' })
  activity_tag_id: number;

  @ManyToOne(() => TimesheetEntry, (entry) => entry.entry_activity_tags, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: TimesheetEntry;

  @ManyToOne(() => ActivityTag, (tag) => tag.entry_activity_tags, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activity_tag_id' })
  activity_tag: ActivityTag;
}
