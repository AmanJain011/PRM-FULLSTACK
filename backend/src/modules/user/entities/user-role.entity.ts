import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { Role } from './role.entity';

/**
 * Junction entity mapping Users to Roles.
 * Support dynamic effective ranges (start and end times).
 */
@Entity('user_roles')
export class UserRole {
  @PrimaryColumn({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @PrimaryColumn({ type: 'bigint', name: 'role_id' })
  role_id: number;

  @ManyToOne(() => User, (user) => user.user_roles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Role, (role) => role.user_roles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @Column({ name: 'effective_from', type: 'timestamp' })
  effective_from: Date;

  @Column({ name: 'effective_to', type: 'timestamp', nullable: true })
  effective_to: Date | null;
}
