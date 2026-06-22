import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Skill } from './skill.entity';

/**
 * Entity representing categories of skills (e.g. Backend, Frontend, DevOps).
 */
@Entity('skill_categories')
export class SkillCategory {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column()
  name: string;

  @OneToMany(() => Skill, (skill) => skill.category, { cascade: true })
  skills: Skill[];
}
