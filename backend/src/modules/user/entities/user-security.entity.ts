import { Entity, PrimaryColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

/**
 * Entity representing security configurations for a User.
 * Stores password hash, OTP, login attempts lockouts, and force change flags.
 */
@Entity('user_security')
export class UserSecurity {
  @PrimaryColumn({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @OneToOne(() => User, (user: User) => user.security, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'password_hash' })
  password_hash: string;

  @Column({ name: 'otp_code', type: 'varchar', nullable: true })
  otp_code: string | null;

  @Column({ name: 'otp_expires_at', type: 'timestamp', nullable: true })
  otp_expires_at: Date | null;

  @Column({ name: 'password_changed_at', type: 'timestamp', nullable: true })
  password_changed_at: Date | null;

  @Column({ name: 'password_expires_at', type: 'timestamp', nullable: true })
  password_expires_at: Date | null;

  @Column({ name: 'last_login_at', type: 'timestamp', nullable: true })
  last_login_at: Date | null;

  @Column({ name: 'failed_login_attempts', default: 0 })
  failed_login_attempts: number;

  @Column({ name: 'locked_until', type: 'timestamp', nullable: true })
  locked_until: Date | null;

  @Column({ name: 'must_change_password', default: false })
  must_change_password: boolean;

  @Column({ name: 'mfa_enabled', default: false })
  mfa_enabled: boolean;
}
