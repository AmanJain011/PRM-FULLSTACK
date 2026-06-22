import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { UserDepartment } from './user-department.entity';

/**
 * Entity representing system departments.
 * Users are mapped to departments via the user_departments table.
 */
@Entity('departments')
export class Department {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column()
  name: string;

  @OneToMany(() => UserDepartment, (userDept) => userDept.department)
  user_departments: UserDepartment[];
}
