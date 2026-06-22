import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserService } from '../../../../src/modules/user/user.service';
import { User } from '@modules/user/entities/user.entity';
import { Role } from '@modules/user/entities/role.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';
import { UserSecurity } from '@modules/user/entities/user-security.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EmailService } from '../../../../src/core/email/email.service';
import { UserRepository } from '../../../../src/modules/user/repositories/user.repository';
import { SecurityRepository } from '../../../../src/modules/user/repositories/security.repository';
import { RoleRepository } from '../../../../src/modules/user/repositories/role.repository';
import { SkillRepository } from '../../../../src/modules/user/repositories/skill.repository';
import { DepartmentRepository } from '../../../../src/modules/user/repositories/department.repository';

describe('UserService', () => {
  let service: UserService;
  let userRepository: any;
  let roleRepository: any;
  let securityRepository: any;
  let allocationRepository: jest.Mocked<Repository<Allocation>>;

  const mockRepo = () => ({
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    save: jest.fn((val) => Promise.resolve(val)),
    delete: jest.fn(),
    remove: jest.fn(),
  });

  const mockUserRepository = () => ({
    findOneById: jest.fn(),
    findOneByUsername: jest.fn(),
    findOneByEmployeeCode: jest.fn(),
    findOneWithSecurity: jest.fn(),
    findOneWithManager: jest.fn(),
    save: jest.fn((val) => Promise.resolve(val)),
    findAll: jest.fn().mockResolvedValue([]),
    findFrozenSubordinates: jest.fn().mockResolvedValue([]),
  });

  const mockSecurityRepository = () => ({
    saveSecurity: jest.fn(),
    savePasswordHistory: jest.fn(),
  });

  const mockRoleRepository = () => ({
    findRoleByCode: jest.fn(),
    createRole: jest.fn(),
    saveUserRole: jest.fn(),
    findUserRole: jest.fn(),
  });

  const mockSkillRepository = () => ({
    getOrCreateCategory: jest.fn(),
    getOrCreateSkill: jest.fn(),
    saveUserSkill: jest.fn(),
    removeUserSkill: jest.fn(),
  });

  const mockDepartmentRepository = () => ({
    deleteUserDepartments: jest.fn(),
    getOrCreateDepartment: jest.fn(),
    saveUserDepartment: jest.fn(),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: UserRepository, useValue: mockUserRepository() },
        { provide: SecurityRepository, useValue: mockSecurityRepository() },
        { provide: RoleRepository, useValue: mockRoleRepository() },
        { provide: SkillRepository, useValue: mockSkillRepository() },
        { provide: DepartmentRepository, useValue: mockDepartmentRepository() },
        { provide: getRepositoryToken(Allocation), useValue: mockRepo() },
        {
          provide: EmailService,
          useValue: {
            sendTimesheetRestored: jest.fn().mockResolvedValue(true),
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    userRepository = module.get<UserRepository>(UserRepository);
    roleRepository = module.get<RoleRepository>(RoleRepository);
    securityRepository = module.get<SecurityRepository>(SecurityRepository);
    allocationRepository = module.get(getRepositoryToken(Allocation));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createUserDto = {
      username: 'johndoe',
      role: 'EMPLOYEE',
      email: 'johndoe@example.com',
      employee_code: 'EMP100',
      full_name: 'John Doe',
      designation: 'Staff Accountant',
    };

    it('should throw ConflictException if username already exists', async () => {
      userRepository.findOneByUsername.mockResolvedValueOnce({ id: 1 } as any);

      await expect(service.create(createUserDto)).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException if employee code already exists', async () => {
      userRepository.findOneByUsername.mockResolvedValueOnce(null);
      userRepository.findOneByEmployeeCode.mockResolvedValueOnce({ id: 1 } as any);

      await expect(service.create(createUserDto)).rejects.toThrow(ConflictException);
    });

    it('should successfully create user', async () => {
      userRepository.findOneByUsername.mockResolvedValueOnce(null);
      userRepository.findOneByEmployeeCode.mockResolvedValueOnce(null);
      userRepository.findOneById.mockResolvedValueOnce({
        id: 10,
        username: 'johndoe',
        user_roles: [{ role: { code: 'EMPLOYEE' } }],
        user_departments: [],
        allocations: [],
        user_skills: [],
      } as any);

      roleRepository.findRoleByCode.mockResolvedValue({ id: 2, code: 'EMPLOYEE' } as any);
      userRepository.save.mockResolvedValue({ id: 10, username: 'johndoe' } as any);

      const result = await service.create(createUserDto);
      expect(result).toBeDefined();
      expect(userRepository.save).toHaveBeenCalled();
    });
  });

  describe('deactivate', () => {
    it('should throw NotFoundException if user not found', async () => {
      userRepository.findOneById.mockResolvedValue(null);
      await expect(service.deactivate(99)).rejects.toThrow(NotFoundException);
    });

    it('should successfully deactivate user', async () => {
      const mockUser = { id: 10, active: true };
      userRepository.findOneById.mockResolvedValue(mockUser as any);
      allocationRepository.find.mockResolvedValue([]);

      await service.deactivate(10);
      expect(mockUser.active).toBe(false);
      expect(userRepository.save).toHaveBeenCalledWith(mockUser);
    });
  });
});
