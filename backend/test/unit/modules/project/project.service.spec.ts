import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectService } from '../../../../src/modules/project/project.service';
import { Project, ProjectStatus } from '@modules/project/entities/project.entity';
import { User } from '@modules/user/entities/user.entity';
import { Milestone, MilestoneStatus } from '@modules/project/entities/milestone.entity';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { SystemConfigService } from '../../../../src/modules/system-config/system-config.service';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { ProjectRepository } from '../../../../src/modules/project/repositories/project.repository';
import { MilestoneRepository } from '../../../../src/modules/project/repositories/milestone.repository';

describe('ProjectService', () => {
  let service: ProjectService;
  let projectRepository: any;
  let userRepository: jest.Mocked<Repository<User>>;
  let milestoneRepository: any;
  let allocationRepository: jest.Mocked<Repository<Allocation>>;

  const mockRepo = () => ({
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    save: jest.fn((val) => Promise.resolve(val)),
    create: jest.fn(),
  });

  const mockProjectRepository = () => ({
    findOneById: jest.fn(),
    findOneWithRelations: jest.fn(),
    findAll: jest.fn().mockResolvedValue([]),
    findManagerProjects: jest.fn().mockResolvedValue([]),
    countActiveProjects: jest.fn(),
    save: jest.fn((val) => Promise.resolve(val)),
  });

  const mockMilestoneRepository = () => ({
    save: jest.fn((val) => Promise.resolve(val)),
    findOneByIdAndProjectId: jest.fn(),
  });

  const mockSystemConfigService = {
    getConfig: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectService,
        { provide: ProjectRepository, useValue: mockProjectRepository() },
        { provide: getRepositoryToken(User), useValue: mockRepo() },
        { provide: MilestoneRepository, useValue: mockMilestoneRepository() },
        { provide: getRepositoryToken(Timesheet), useValue: mockRepo() },
        { provide: getRepositoryToken(Allocation), useValue: mockRepo() },
        { provide: SystemConfigService, useValue: mockSystemConfigService },
      ],
    }).compile();

    service = module.get<ProjectService>(ProjectService);
    projectRepository = module.get<ProjectRepository>(ProjectRepository);
    userRepository = module.get(getRepositoryToken(User));
    milestoneRepository = module.get<MilestoneRepository>(MilestoneRepository);
    allocationRepository = module.get(getRepositoryToken(Allocation));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createProjectDto = {
      name: 'PRM Management Tool',
      description: 'PRM software tools suite',
      start_date: '2026-06-01T00:00:00.000Z',
      end_date: '2026-12-31T00:00:00.000Z',
      status: ProjectStatus.PLANNED,
      manager_id: 5,
      manager_allocation_percentage: 10,
    };

    it('should throw NotFoundException if manager user not found', async () => {
      userRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.create(createProjectDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if manager is not a MANAGER or ADMIN', async () => {
      userRepository.findOne.mockResolvedValueOnce({
        id: 5,
        user_roles: [{ role: { code: 'EMPLOYEE' } }],
      } as any);

      await expect(service.create(createProjectDto)).rejects.toThrow(BadRequestException);
    });

    it('should successfully create project', async () => {
      userRepository.findOne.mockResolvedValueOnce({
        id: 5,
        user_roles: [{ role: { code: 'MANAGER' } }],
      } as any);
      projectRepository.save.mockResolvedValueOnce({
        id: 1,
        name: 'PRM Management Tool',
        code: 'PRM-1234',
        start_date: new Date('2026-06-01'),
        end_date: new Date('2026-12-31'),
      } as any);
      allocationRepository.findOne.mockResolvedValueOnce(null);
      allocationRepository.save.mockResolvedValueOnce({ id: 11 } as any);

      const result = await service.create(createProjectDto);
      expect(result).toBeDefined();
    });
  });

  describe('addMilestone', () => {
    it('should throw NotFoundException if project not found', async () => {
      projectRepository.findOneById.mockResolvedValueOnce(null);

      await expect(
        service.addMilestone(99, {
          title: 'Milestone 1',
          due_date: '2026-07-01T00:00:00.000Z',
          status: MilestoneStatus.NOT_STARTED,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findOne', () => {
    beforeEach(() => {
      mockSystemConfigService.getConfig.mockResolvedValue({ max_weekly_hours: 40 });
    });

    it('should throw NotFoundException if project is not found', async () => {
      projectRepository.findOneWithRelations.mockResolvedValueOnce(null);

      await expect(service.findOne(999, { id: 1, role: 'ADMIN' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if user is a MANAGER but not assigned to the project', async () => {
      projectRepository.findOneWithRelations.mockResolvedValueOnce({
        id: 1,
        manager_user_id: 2,
        milestones: [],
        allocations: [],
      } as any);

      await expect(service.findOne(1, { id: 3, role: 'MANAGER' })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return project details if user is the assigned MANAGER', async () => {
      const mockProject = {
        id: 1,
        name: 'Manager Project',
        manager_user_id: 3,
        milestones: [],
        allocations: [],
      };
      projectRepository.findOneWithRelations.mockResolvedValueOnce(mockProject as any);

      const result = await service.findOne(1, { id: 3, role: 'MANAGER' });
      expect(result).toBeDefined();
      expect(result.project_id).toBe(1);
      expect(result.manager_id).toBe(3);
    });

    it('should return project details if user is an ADMIN', async () => {
      const mockProject = {
        id: 1,
        name: 'Admin Project',
        manager_user_id: 3,
        milestones: [],
        allocations: [],
      };
      projectRepository.findOneWithRelations.mockResolvedValueOnce(mockProject as any);

      const result = await service.findOne(1, { id: 2, role: 'ADMIN' });
      expect(result).toBeDefined();
      expect(result.project_id).toBe(1);
    });
  });
});
