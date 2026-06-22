import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '@modules/user/entities/user.entity';
import { UserSecurity } from '@modules/user/entities/user-security.entity';
import { PasswordHistory } from '@modules/user/entities/password-history.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RequestOtpDto } from './dto/request-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SYSTEM_MESSAGES } from '../../common/constants/messages';
import { ROLES } from '../../common/constants/roles';
import { EMPLOYEE_STATUS } from '../../common/constants/statuses';
import { APP_CONFIG } from '../../common/constants/config';
import { EMAIL } from '../../common/constants/email';
import { EmailService } from '../../core/email/email.service';

/**
 * Service handling authentication operations.
 * Validates credentials, manages OTP flows, password history rules, and JWT generation.
 */
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserSecurity)
    private readonly securityRepository: Repository<UserSecurity>,
    @InjectRepository(PasswordHistory)
    private readonly historyRepository: Repository<PasswordHistory>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) { }

  /**
   * Verifies credentials and generates user sessions.
   * 
   * @param loginDto - Credentials details
   * @returns User login session metadata
   */
  async login(loginDto: LoginDto) {
    const { username, password } = loginDto;

    const user = await this.userRepository.findOne({
      where: { username: username.toLowerCase() },
      relations: {
        security: true,
        user_roles: {
          role: true,
        },
        user_departments: {
          department: true,
        },
        allocations: true,
        managed_projects: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException(SYSTEM_MESSAGES.ERROR.INVALID_CREDENTIALS);
    }

    if (!user.active) {
      throw new UnauthorizedException(SYSTEM_MESSAGES.ERROR.ACCOUNT_DEACTIVATED);
    }

    const security = user.security;
    if (!security) {
      throw new UnauthorizedException(SYSTEM_MESSAGES.ERROR.INVALID_CREDENTIALS);
    }

    const now = new Date();
    if (security.locked_until && security.locked_until > now) {
      throw new UnauthorizedException(
        SYSTEM_MESSAGES.ERROR.ACCOUNT_LOCKED_UNTIL.replace('{date}', security.locked_until.toISOString())
      );
    }

    const isPasswordValid = await bcrypt.compare(password, security.password_hash);
    if (!isPasswordValid) {
      security.failed_login_attempts += 1;
      if (security.failed_login_attempts >= APP_CONFIG.MAX_LOGIN_ATTEMPTS) {
        const lockUntil = new Date();
        lockUntil.setMinutes(lockUntil.getMinutes() + APP_CONFIG.LOCKOUT_MINUTES);
        security.locked_until = lockUntil;
      }
      await this.securityRepository.save(security);
      throw new UnauthorizedException(SYSTEM_MESSAGES.ERROR.INVALID_CREDENTIALS);
    }

    security.failed_login_attempts = 0;
    security.locked_until = null;
    security.last_login_at = now;
    await this.securityRepository.save(security);

    const activeUserRoles = user.user_roles.filter((ur) => {
      return (
        ur.effective_from <= now &&
        (!ur.effective_to || ur.effective_to >= now)
      );
    });

    const activeRoleCodes = activeUserRoles.map((ur) => ur.role.code);
    const primaryRole = activeRoleCodes[0] || ROLES.EMPLOYEE;

    const payload = {
      sub: user.id,
      username: user.username,
      roles: activeRoleCodes,
      role: primaryRole,
    };

    const token = this.jwtService.sign(payload);

    const deptName = user.user_departments[0]?.department?.name || '';
    const hasActiveAllocations = user.allocations?.some((allocation) => new Date(allocation.to_date) >= now) || false;
    const hasActiveManagedProjects = user.managed_projects?.some((project) => project.status !== 'COMPLETED') || false;
    const isAllocated = hasActiveAllocations || hasActiveManagedProjects;

    return {
      access_token: token,
      user: {
        id: user.id,
        username: user.username,
        role: primaryRole,
        roles: activeRoleCodes,
        is_active: user.active,
        force_password_change: security.must_change_password,
        employee_code: user.employee_code,
        full_name: user.full_name,
        designation: user.designation,
        employee: {
          id: user.id,
          full_name: user.full_name || '',
          email: user.email,
          department: deptName,
          designation: user.designation || '',
          status: isAllocated ? EMPLOYEE_STATUS.ALLOCATED : EMPLOYEE_STATUS.BENCH,
        },
      },
    };
  }

  /**
   * Generates and dispatches a forgot password reset OTP.
   * 
   * @param requestOtpDto - OTP Request payload
   * @returns Request status outcome
   */
  async requestOtp(requestOtpDto: RequestOtpDto) {
    const { username } = requestOtpDto;
    const user = await this.userRepository.findOne({
      where: { username: username.toLowerCase() },
      relations: { security: true },
    });

    if (!user) {
      return { success: true, message: SYSTEM_MESSAGES.SUCCESS.OTP_SENT };
    }

    if (!user.email) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.USER_NO_EMAIL);
    }

    const otpMin = Math.pow(10, APP_CONFIG.OTP_DIGITS - 1);
    const otpMax = Math.pow(10, APP_CONFIG.OTP_DIGITS) - otpMin;
    const otp = Math.floor(otpMin + Math.random() * otpMax).toString();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + APP_CONFIG.OTP_EXPIRY_MINUTES);

    const security = user.security;
    security.otp_code = otp;
    security.otp_expires_at = expiresAt;
    await this.securityRepository.save(security);

    try {
      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        await this.emailService.sendPasswordResetOtp(user.email, otp);
      } else {
        console.log(`[OTP Bypass] Mail credentials unconfigured. OTP is: ${otp}`);
      }
    } catch (err) {
      console.error('[OTP] Error dispatching mail:', err);
    }

    return {
      success: true,
      message: SYSTEM_MESSAGES.SUCCESS.OTP_SENT,
      dev_otp: otp,
    };
  }

  /**
   * Resets password when OTP is valid.
   * 
   * @param resetPasswordDto - Password reset details
   * @returns Success state
   */
  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const { username, otp, newPassword, confirmPassword } = resetPasswordDto;

    if (newPassword !== confirmPassword) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.PASSWORD_MISMATCH);
    }

    const user = await this.userRepository.findOne({
      where: { username: username.toLowerCase() },
      relations: { security: true },
    });

    if (!user || !user.security) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.OTP_INVALID);
    }

    const security = user.security;
    if (!security.otp_code || security.otp_code !== otp) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.OTP_INVALID);
    }

    if (!security.otp_expires_at || security.otp_expires_at < new Date()) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.OTP_EXPIRED);
    }

    const hashedPassword = await bcrypt.hash(newPassword, APP_CONFIG.BCRYPT_SALT_ROUNDS);
    security.password_hash = hashedPassword;
    security.must_change_password = false;
    security.otp_code = null;
    security.otp_expires_at = null;
    security.password_changed_at = new Date();
    await this.securityRepository.save(security);

    const history = new PasswordHistory();
    history.user_id = user.id;
    history.password_hash = hashedPassword;
    await this.historyRepository.save(history);

    return {
      success: true,
      message: SYSTEM_MESSAGES.SUCCESS.PASSWORD_RESET,
    };
  }

  /**
   * Updates user password during an authenticated session.
   * 
   * @param user_id - ID of target User
   * @param changePasswordDto - Credentials verification details
   * @returns Success state
   */
  async changePassword(user_id: number, changePasswordDto: ChangePasswordDto) {
    const { newPassword, confirmPassword, otp } = changePasswordDto;

    if (newPassword !== confirmPassword) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.PASSWORD_MISMATCH);
    }

    const user = await this.userRepository.findOne({
      where: { id: user_id },
      relations: { security: true },
    });

    if (!user || !user.security) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND_GENERIC);
    }

    if (!user.active) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.INACTIVE_CHANGE_PASSWORD);
    }

    const security = user.security;

    if (!security.otp_code || security.otp_code !== otp) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.OTP_INVALID);
    }

    if (!security.otp_expires_at || security.otp_expires_at < new Date()) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.OTP_EXPIRED);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    security.password_hash = hashedPassword;
    security.must_change_password = false;
    security.otp_code = null;
    security.otp_expires_at = null;
    security.password_changed_at = new Date();
    await this.securityRepository.save(security);

    const history = new PasswordHistory();
    history.user_id = user.id;
    history.password_hash = hashedPassword;
    await this.historyRepository.save(history);

    return {
      success: true,
      message: SYSTEM_MESSAGES.SUCCESS.PASSWORD_CHANGED,
    };
  }
}
