import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiService } from '@modules/ai/ai.service';
import { AiMockService } from '@modules/ai/ai-mock.service';
import { User } from '@modules/user/entities/user.entity';
import { Project } from '@modules/project/entities/project.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { ProjectService } from '@modules/project/project.service';
import { SystemConfigService } from '@modules/system-config/system-config.service';
import { LlmProviderFactory } from '@modules/ai/providers/provider.factory';
import { NotFoundException } from '@nestjs/common';

describe('AiService', () => {
  let service: AiService;
  let userRepository: jest.Mocked<Repository<User>>;
  let projectRepository: jest.Mocked<Repository<Project>>;
  let projectService: jest.Mocked<ProjectService>;
  let systemConfigService: jest.Mocked<SystemConfigService>;

  const mockUserRepository = {
    find: jest.fn(),
  };

  const mockProjectRepository = {
    findOne: jest.fn(),
  };

  const mockAllocationRepository = {
    find: jest.fn(),
  };

  const mockTimesheetRepository = {
    find: jest.fn(),
  };

  const mockProjectService = {
    computeProjectHealth: jest.fn(),
  };

  const mockSystemConfigService = {
    getConfig: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        AiMockService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Project),
          useValue: mockProjectRepository,
        },
        {
          provide: getRepositoryToken(Allocation),
          useValue: mockAllocationRepository,
        },
        {
          provide: getRepositoryToken(Timesheet),
          useValue: mockTimesheetRepository,
        },
        {
          provide: ProjectService,
          useValue: mockProjectService,
        },
        {
          provide: SystemConfigService,
          useValue: mockSystemConfigService,
        },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
    userRepository = module.get(getRepositoryToken(User));
    projectRepository = module.get(getRepositoryToken(Project));
    projectService = module.get(ProjectService);
    systemConfigService = module.get(SystemConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('skillMatch', () => {
    const skillMatchDto = {
      requirement_description: 'Need a developer who knows NestJS and databases.',
      hours_needed: 20,
    };

    it('should fall back to mock matching when LLM provider is not configured', async () => {
      systemConfigService.getConfig.mockResolvedValue({
        max_weekly_hours: 40,
        llm_provider: 'none',
      });

      userRepository.find.mockResolvedValue([
        {
          id: 1,
          username: 'karan',
          full_name: 'Karan Patel',
          designation: 'Software Engineer',
          active: true,
          user_roles: [
            {
              role: { code: 'EMPLOYEE' },
              effective_from: new Date('2020-01-01'),
            },
          ],
          user_departments: [],
          user_skills: [
            {
              proficiency_level: 'Advanced',
              skill: { name: 'NestJS', category: { name: 'Backend' } },
            },
          ],
          allocations: [],
        },
      ] as any);

      jest.spyOn(LlmProviderFactory, 'create').mockReturnValue(null);

      const result = await service.skillMatch(skillMatchDto);

      expect(result).toHaveLength(1);
      expect(result[0].full_name).toBe('Karan Patel');
      expect(result[0].availableCapacity).toBe(100);
    });
  });

  describe('getProjectRiskSummary', () => {
    it('should throw NotFoundException if project does not exist', async () => {
      projectRepository.findOne.mockResolvedValue(null);

      await expect(service.getProjectRiskSummary(99)).rejects.toThrow(NotFoundException);
    });

    it('should get project status summary correctly using mock builder fallback', async () => {
      const mockProject = {
        id: 1,
        name: 'Project A',
        status: 'ACTIVE',
        manager: { username: 'manager1' },
        milestones: [],
        allocations: [],
      };
      projectRepository.findOne.mockResolvedValue(mockProject as any);
      systemConfigService.getConfig.mockResolvedValue({ llm_provider: 'none' });
      projectService.computeProjectHealth.mockResolvedValue({
        health_status: 'ON_TRACK',
        milestoneWarnings: [],
        timesheetWarnings: [],
      });
      jest.spyOn(LlmProviderFactory, 'create').mockReturnValue(null);

      const result = await service.getProjectRiskSummary(1);
      expect(result.riskSummary).toContain('Project "Project A" is currently scored as ON_TRACK health');
    });
  });
});
