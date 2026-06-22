import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { Skill } from './skill.entity';

/**
 * Junction entity mapping Users to Skills with their proficiency levels.
 */
@Entity('user_skills')
export class UserSkill {
  @PrimaryColumn({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @PrimaryColumn({ type: 'bigint', name: 'skill_id' })
  skill_id: number;

  @ManyToOne(() => User, (user) => user.user_skills, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Skill, (skill) => skill.user_skills, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'skill_id' })
  skill: Skill;

  @Column({ name: 'proficiency_level' })
  proficiency_level: string;
}
