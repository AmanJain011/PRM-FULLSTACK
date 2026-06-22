import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { UserSecurity } from './user-security.entity';
import { PasswordHistory } from './password-history.entity';
import { UserRole } from './user-role.entity';
import { UserDepartment } from './user-department.entity';
import { UserSkill } from './user-skill.entity';
import { Project } from '../../project/entities/project.entity';
import { ProjectMember } from '../../project/entities/project-member.entity';
import { Allocation } from '../../allocation/entities/allocation.entity';
import { Timesheet } from '../../timesheet/entities/timesheet.entity';

/**
 * Entity representing a system User.
 * Linked directly to security configs, allocations, timesheets, and projects.
 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ unique: true })
  username: string;

  @Column()
  email: string;

  @Column({ unique: true, name: 'employee_code' })
  employee_code: string;

  @Column({ name: 'full_name', type: 'varchar', nullable: true })
  full_name: string;

  @Column({ name: 'designation', type: 'varchar', nullable: true })
  designation: string;

  @Column({ default: true })
  active: boolean;

  @Column({ name: 'timesheet_frozen', type: 'boolean', default: false })
  timesheet_frozen: boolean;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;

  @Column({ name: 'reporting_manager_id', type: 'bigint', nullable: true })
  reporting_manager_id: number | null;

  @ManyToOne(() => User, (user) => user.subordinates, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reporting_manager_id' })
  reporting_manager: User | null;

  @OneToMany(() => User, (user) => user.reporting_manager)
  subordinates: User[];

  @OneToOne(() => UserSecurity, (security: UserSecurity) => security.user, { cascade: true })
  security: UserSecurity;

  @OneToMany(() => PasswordHistory, (history: PasswordHistory) => history.user, { cascade: true })
  password_histories: PasswordHistory[];

  @OneToMany(() => UserRole, (ur: UserRole) => ur.user, { cascade: true })
  user_roles: UserRole[];

  @OneToMany(() => UserDepartment, (userDept: UserDepartment) => userDept.user, { cascade: true })
  user_departments: UserDepartment[];

  @OneToMany(() => UserSkill, (us: UserSkill) => us.user, { cascade: true })
  user_skills: UserSkill[];

  @OneToMany(() => Project, (project: Project) => project.manager)
  managed_projects: Project[];

  @OneToMany(() => ProjectMember, (member: ProjectMember) => member.user)
  project_members: ProjectMember[];

  @OneToMany(() => Allocation, (allocation: Allocation) => allocation.user)
  allocations: Allocation[];

  @OneToMany(() => Timesheet, (timesheet: Timesheet) => timesheet.user)
  timesheets: Timesheet[];
}
