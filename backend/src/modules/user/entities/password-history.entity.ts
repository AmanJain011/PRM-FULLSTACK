import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from './user.entity';

/**
 * Entity tracking history of password changes for Users.
 * Used to implement security rules preventing reuse of passwords.
 */
@Entity('password_history')
export class PasswordHistory {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint', name: 'user_id' })
  user_id: number;

  @ManyToOne(() => User, (user) => user.password_histories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'password_hash' })
  password_hash: string;

  @CreateDateColumn({ name: 'changed_at' })
  changed_at: Date;
}
