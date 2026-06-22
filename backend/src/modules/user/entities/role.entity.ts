import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { UserRole } from './user-role.entity';

/**
 * Entity representing system roles.
 * Governs dynamic user authorizations (e.g. ADMIN, MANAGER).
 */
@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @OneToMany(() => UserRole, (ur) => ur.role)
  user_roles: UserRole[];
}