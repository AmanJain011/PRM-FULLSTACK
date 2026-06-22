import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { SkillCategory } from './skill-category.entity';
import { UserSkill } from './user-skill.entity';

/**
 * Entity representing skills (e.g. NestJS, React).
 * Associated with a specific SkillCategory.
 */
@Entity('skills')
export class Skill {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint', name: 'category_id' })
  category_id: number;

  @ManyToOne(() => SkillCategory, (category) => category.skills, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'category_id' })
  category: SkillCategory;

  @Column()
  name: string;

  @OneToMany(() => UserSkill, (us) => us.skill)
  user_skills: UserSkill[];
}
