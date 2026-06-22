import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { Department } from './department.entity';

/**
 * Junction entity mapping Users to Departments.
 * Enables users to belong to multiple departments.
 */
@Entity('user_departments')
export class UserDepartment {
  @PrimaryColumn({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @PrimaryColumn({ type: 'bigint', name: 'department_id' })
  department_id: number;

  @ManyToOne(() => User, (user) => user.user_departments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Department, (dept) => dept.user_departments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'department_id' })
  department: Department;
}
