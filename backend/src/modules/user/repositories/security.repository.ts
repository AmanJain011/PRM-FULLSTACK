import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSecurity } from '@modules/user/entities/user-security.entity';
import { PasswordHistory } from '@modules/user/entities/password-history.entity';

/**
 * Custom Repository managing user security credentials and password history.
 */
@Injectable()
export class SecurityRepository {
  constructor(
    @InjectRepository(UserSecurity)
    private readonly securityRepository: Repository<UserSecurity>,
    @InjectRepository(PasswordHistory)
    private readonly historyRepository: Repository<PasswordHistory>,
  ) {}

  /**
   * Persists user security credentials.
   */
  async saveSecurity(security: UserSecurity): Promise<UserSecurity> {
    return this.securityRepository.save(security);
  }

  /**
   * Records password changes to historical logs.
   */
  async savePasswordHistory(user_id: number, password_hash: string): Promise<PasswordHistory> {
    const history = new PasswordHistory();
    history.user_id = user_id;
    history.password_hash = password_hash;
    return this.historyRepository.save(history);
  }
}
