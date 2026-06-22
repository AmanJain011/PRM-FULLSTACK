import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@modules/user/entities/user.entity';
import { SYSTEM_MESSAGES } from '../../common/constants/messages';
import { ROLES } from '../../common/constants/roles';

/**
 * Passport JWT Strategy extracting and validating bearer tokens,
 * injecting authenticated user sessions into NestJS requests.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'prm_super_secret_key_123'),
    });
  }

  /**
   * Decodes JWT payload and queries DB to fetch current active profile/roles.
   * 
   * @param payload - Decoded JWT payload attributes
   * @returns Request user context injected in controllers
   */
  async validate(payload: { sub: number; username: string }) {
    const user = await this.userRepository.findOne({
      where: { id: payload.sub, active: true },
      relations: {
        security: true,
        user_roles: {
          role: true,
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND_OR_DEACTIVATED);
    }

    const now = new Date();
    const activeRoles = user.user_roles
      .filter((ur) => ur.effective_from <= now && (!ur.effective_to || ur.effective_to >= now))
      .map((ur) => ur.role.code);

    return {
      id: user.id,
      username: user.username,
      role: activeRoles[0] || ROLES.EMPLOYEE,
      roles: activeRoles,
      force_password_change: user.security?.must_change_password || false,
    };
  }
}
