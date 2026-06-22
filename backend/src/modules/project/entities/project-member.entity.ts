import { Entity, PrimaryColumn, ManyToOne, JoinColumn, Column } from 'typeorm';
import { Project } from './project.entity';
import { User } from '../../user/entities/user.entity';
import { ProjectMemberRole } from './project-member-role.entity';

/**
 * Junction entity mapping Users (members) to Projects with specific Roles.
 */
@Entity('project_members')
export class ProjectMember {
  @PrimaryColumn({ type: 'bigint', name: 'project_id' })
  project_id: number;

  @PrimaryColumn({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @Column({ name: 'project_role_id', type: 'bigint' })
  project_role_id: number;

  @ManyToOne(() => Project, (project) => project.project_members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @ManyToOne(() => User, (user) => user.project_members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => ProjectMemberRole, (role) => role.project_members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_role_id' })
  project_role: ProjectMemberRole;
}
