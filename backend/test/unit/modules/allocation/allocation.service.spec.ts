import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AllocationService } from '../../../../src/modules/allocation/allocation.service';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { User } from '@modules/user/entities/user.entity';
import { Project, ProjectStatus } from '@modules/project/entities/project.entity';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AllocationRepository } from '../../../../src/modules/allocation/repositories/allocation.repository';

describe('AllocationService', () => {
  let service: AllocationService;
  let allocationRepository: any;
  let userRepository: jest.Mocked<Repository<User>>;
  let projectRepository: jest.Mocked<Repository<Project>>;

  const mockAllocationRepository = {
    find: jest.fn(),
    findOneById: jest.fn(),
    save: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockProjectRepository = {
    findOne: jest.fn(),
    count: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AllocationService,
        {
          provide: AllocationRepository,
          useValue: mockAllocationRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Project),
          useValue: mockProjectRepository,
        },
      ],
    }).compile();

    service = module.get<AllocationService>(AllocationService);
    allocationRepository = module.get<AllocationRepository>(AllocationRepository);
    userRepository = module.get(getRepositoryToken(User));
    projectRepository = module.get(getRepositoryToken(Project));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      project_id: 1,
      employee_id: 2,
      from_date: '2026-06-01T00:00:00.000Z',
      to_date: '2026-06-10T00:00:00.000Z',
      utilisation_percentage: 50,
    };

    it('should throw BadRequestException if from_date >= to_date', async () => {
      await expect(
        service.create({
          ...createDto,
          from_date: '2026-06-15T00:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if user is not found', async () => {
      userRepository.findOne.mockResolvedValue(null);
      await expect(service.create(createDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if user is inactive', async () => {
      userRepository.findOne.mockResolvedValue({ id: 2, active: false } as any);
      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if project is not found', async () => {
      userRepository.findOne.mockResolvedValue({ id: 2, active: true } as any);
      projectRepository.findOne.mockResolvedValue(null);
      await expect(service.create(createDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if project is on hold', async () => {
      userRepository.findOne.mockResolvedValue({ id: 2, active: true } as any);
      projectRepository.findOne.mockResolvedValue({ id: 1, status: ProjectStatus.ON_HOLD } as any);
      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if allocation causes utilization > 100%', async () => {
      userRepository.findOne.mockResolvedValue({ id: 2, active: true } as any);
      projectRepository.findOne.mockResolvedValue({ id: 1, status: ProjectStatus.ACTIVE } as any);
      allocationRepository.find.mockResolvedValue([
        {
          id: 9,
          from_date: new Date('2026-05-20'),
          to_date: new Date('2026-06-05'),
          utilization_pct: 60,
        },
      ] as any);

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });

    it('should successfully save allocation if validations pass', async () => {
      userRepository.findOne.mockResolvedValue({ id: 2, active: true } as any);
      projectRepository.findOne.mockResolvedValue({ id: 1, status: ProjectStatus.ACTIVE } as any);
      allocationRepository.find.mockResolvedValue([]);
      allocationRepository.save.mockResolvedValue({ id: 10 } as any);

      const result = await service.create(createDto);
      expect(result).toBeDefined();
      expect(allocationRepository.save).toHaveBeenCalled();
    });
  });

  describe('endAllocation', () => {
    it('should throw NotFoundException if allocation not found', async () => {
      allocationRepository.findOneById.mockResolvedValue(null);
      await expect(service.endAllocation(99)).rejects.toThrow(NotFoundException);
    });

    it('should successfully end the allocation', async () => {
      const mockAlloc = { id: 10, to_date: new Date() };
      allocationRepository.findOneById.mockResolvedValue(mockAlloc as any);
      await service.endAllocation(10);
      expect(allocationRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ id: 10 }),
      );
    });
  });
});
