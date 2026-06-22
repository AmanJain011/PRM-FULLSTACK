import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { ProjectMember } from './project-member.entity';

/**
 * Entity representing role roles within a Project (e.g. Scrum Master, Lead Developer).
 */
@Entity('project_member_roles')
export class ProjectMemberRole {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column()
  name: string;

  @OneToMany(() => ProjectMember, (member) => member.project_role)
  project_members: ProjectMember[];
}
