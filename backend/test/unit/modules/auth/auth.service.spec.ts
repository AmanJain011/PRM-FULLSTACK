import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../../../../src/modules/auth/auth.service';
import { User } from '@modules/user/entities/user.entity';
import { UserSecurity } from '@modules/user/entities/user-security.entity';
import { PasswordHistory } from '@modules/user/entities/password-history.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';
import { EmailService } from '../../../../src/core/email/email.service';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

jest.mock('bcryptjs');

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: jest.Mocked<Repository<User>>;
  let securityRepository: jest.Mocked<Repository<UserSecurity>>;
  let jwtService: jest.Mocked<JwtService>;

  const mockRepo = () => ({
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
  });

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockEmailService = {
    sendPasswordResetOtp: jest.fn().mockResolvedValue(true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockRepo() },
        { provide: getRepositoryToken(UserSecurity), useValue: mockRepo() },
        { provide: getRepositoryToken(PasswordHistory), useValue: mockRepo() },
        { provide: getRepositoryToken(UserRole), useValue: mockRepo() },
        { provide: JwtService, useValue: mockJwtService },
        { provide: EmailService, useValue: mockEmailService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userRepository = module.get(getRepositoryToken(User));
    securityRepository = module.get(getRepositoryToken(UserSecurity));
    jwtService = module.get(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should throw UnauthorizedException if user is not found', async () => {
      userRepository.findOne.mockResolvedValue(null);

      await expect(
        service.login({ username: 'unknown', password: 'password' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      userRepository.findOne.mockResolvedValue({ id: 1, active: false } as any);

      await expect(
        service.login({ username: 'inactive', password: 'password' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password comparison fails', async () => {
      userRepository.findOne.mockResolvedValue({
        id: 1,
        active: true,
        username: 'test',
        user_departments: [],
        security: {
          password_hash: 'hash',
          failed_login_attempts: 0,
          locked_until: null,
        },
      } as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ username: 'test', password: 'wrongpassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should login successfully and return access token', async () => {
      userRepository.findOne.mockResolvedValue({
        id: 1,
        active: true,
        username: 'test',
        user_roles: [{ role: { code: 'EMPLOYEE' } }],
        user_departments: [],
        security: {
          password_hash: 'hash',
          failed_login_attempts: 0,
          locked_until: null,
        },
      } as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.sign.mockReturnValue('jwt-token');

      const result = await service.login({ username: 'test', password: 'correctpassword' });

      expect(result.access_token).toBe('jwt-token');
      expect(result.user.username).toBe('test');
    });
  });
});
