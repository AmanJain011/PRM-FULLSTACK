import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { EntryActivityTag } from './entry-activity-tag.entity';

/**
 * Entity representing global activity tags (e.g. Coding, Debugging).
 */
@Entity('activity_tags')
export class ActivityTag {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ unique: true })
  name: string;

  @OneToMany(() => EntryActivityTag, (tag) => tag.activity_tag)
  entry_activity_tags: EntryActivityTag[];
}
