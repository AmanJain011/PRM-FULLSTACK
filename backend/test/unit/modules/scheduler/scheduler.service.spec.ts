import { Test, TestingModule } from '@nestjs/testing';
import { SchedulerRegistry } from '@nestjs/schedule';
import { SchedulerService } from '../../../../src/modules/scheduler/scheduler.service';
import { SystemConfigService } from '../../../../src/modules/system-config/system-config.service';
import { TimesheetAuditService } from '../../../../src/modules/scheduler/timesheet-audit.service';
import { ProjectRiskAuditService } from '../../../../src/modules/scheduler/project-risk-audit.service';

describe('SchedulerService', () => {
  let service: SchedulerService;
  let systemConfigService: jest.Mocked<SystemConfigService>;
  let schedulerRegistry: jest.Mocked<SchedulerRegistry>;

  const mockSystemConfigService = {
    getConfig: jest.fn(),
  };

  const mockSchedulerRegistry = {
    addCronJob: jest.fn(),
    deleteCronJob: jest.fn(),
    doesExist: jest.fn(),
  };

  const mockTimesheetAuditService = {
    runTimesheetRemindersAndFreezes: jest.fn(),
  };

  const mockProjectRiskAuditService = {
    runProjectRiskHealthAlerts: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchedulerService,
        { provide: SystemConfigService, useValue: mockSystemConfigService },
        { provide: SchedulerRegistry, useValue: mockSchedulerRegistry },
        { provide: TimesheetAuditService, useValue: mockTimesheetAuditService },
        { provide: ProjectRiskAuditService, useValue: mockProjectRiskAuditService },
      ],
    }).compile();

    service = module.get<SchedulerService>(SchedulerService);
    systemConfigService = module.get(SystemConfigService);
    schedulerRegistry = module.get(SchedulerRegistry);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('setupScheduler', () => {
    it('should setup cron job dynamically from config', async () => {
      systemConfigService.getConfig.mockResolvedValue({
        scheduler_interval: '0 0 * * *',
      });
      mockSchedulerRegistry.doesExist.mockReturnValue(false);

      await service.setupScheduler();

      expect(schedulerRegistry.addCronJob).toHaveBeenCalled();
    });

    it('should delete old cron job if it already exists', async () => {
      systemConfigService.getConfig.mockResolvedValue({
        scheduler_interval: '0 0 * * *',
      });
      mockSchedulerRegistry.doesExist.mockReturnValue(true);

      await service.setupScheduler();

      expect(schedulerRegistry.deleteCronJob).toHaveBeenCalled();
      expect(schedulerRegistry.addCronJob).toHaveBeenCalled();
    });
  });
});
