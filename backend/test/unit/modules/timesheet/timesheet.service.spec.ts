import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TimesheetService } from '../../../../src/modules/timesheet/timesheet.service';
import { Timesheet, TimesheetStatus } from '@modules/timesheet/entities/timesheet.entity';
import { TimesheetEntry } from '@modules/timesheet/entities/timesheet-entry.entity';
import { ActivityTag } from '@modules/timesheet/entities/activity-tag.entity';
import { EntryActivityTag } from '@modules/timesheet/entities/entry-activity-tag.entity';
import { User } from '@modules/user/entities/user.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Project } from '@modules/project/entities/project.entity';
import { SystemConfigService } from '../../../../src/modules/system-config/system-config.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('TimesheetService', () => {
  let service: TimesheetService;
  let timesheetRepository: jest.Mocked<Repository<Timesheet>>;
  let userRepository: jest.Mocked<Repository<User>>;

  const mockRepo = () => ({
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
  });

  const mockSystemConfigService = {
    getConfig: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TimesheetService,
        { provide: getRepositoryToken(Timesheet), useValue: mockRepo() },
        { provide: getRepositoryToken(TimesheetEntry), useValue: mockRepo() },
        { provide: getRepositoryToken(ActivityTag), useValue: mockRepo() },
        { provide: getRepositoryToken(EntryActivityTag), useValue: mockRepo() },
        { provide: getRepositoryToken(User), useValue: mockRepo() },
        { provide: getRepositoryToken(Allocation), useValue: mockRepo() },
        { provide: getRepositoryToken(Project), useValue: mockRepo() },
        { provide: SystemConfigService, useValue: mockSystemConfigService },
      ],
    }).compile();

    service = module.get<TimesheetService>(TimesheetService);
    timesheetRepository = module.get(getRepositoryToken(Timesheet));
    userRepository = module.get(getRepositoryToken(User));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getMyAllocations', () => {
    it('should throw NotFoundException if user not found', async () => {
      userRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.getMyAllocations(99, '2026-06-01')).rejects.toThrow(NotFoundException);
    });
  });

  describe('approveTimesheet', () => {
    const mockUser = { id: 1, role: 'MANAGER' };

    it('should throw NotFoundException if timesheet not found', async () => {
      timesheetRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.approveTimesheet(mockUser, 99)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if timesheet is already approved', async () => {
      timesheetRepository.findOne.mockResolvedValueOnce({
        id: 10,
        status: TimesheetStatus.APPROVED,
        entries: [],
      } as any);

      await expect(service.approveTimesheet(mockUser, 10)).rejects.toThrow(BadRequestException);
    });
  });
});
