import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemConfigService } from '../../../../src/modules/system-config/system-config.service';
import { SystemConfiguration } from '@modules/system-config/entities/system-configuration.entity';
import { SchedulerService } from '../../../../src/modules/scheduler/scheduler.service';

describe('SystemConfigService', () => {
  let service: SystemConfigService;
  let configRepository: jest.Mocked<Repository<SystemConfiguration>>;
  let schedulerService: jest.Mocked<SchedulerService>;

  const mockConfigRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockSchedulerService = {
    setupScheduler: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SystemConfigService,
        {
          provide: getRepositoryToken(SystemConfiguration),
          useValue: mockConfigRepository,
        },
        {
          provide: SchedulerService,
          useValue: mockSchedulerService,
        },
      ],
    }).compile();

    service = module.get<SystemConfigService>(SystemConfigService);
    configRepository = module.get(getRepositoryToken(SystemConfiguration));
    schedulerService = module.get(SchedulerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getConfig', () => {
    it('should return default values when db is empty', async () => {
      configRepository.find.mockResolvedValue([]);
      const config = await service.getConfig();
      expect(config.llm_provider).toBe('gemini');
      expect(config.max_weekly_hours).toBe(40);
    });

    it('should map database values correctly', async () => {
      configRepository.find.mockResolvedValue([
        { id: 1, key: 'llm_provider', value: 'self-hosted' },
        { id: 2, key: 'max_weekly_hours', value: '30' },
      ] as any);

      const config = await service.getConfig();
      expect(config.llm_provider).toBe('self-hosted');
      expect(config.max_weekly_hours).toBe(30);
    });
  });

  describe('updateConfig', () => {
    it('should update existing values and save new ones', async () => {
      configRepository.findOne.mockResolvedValueOnce({ key: 'llm_provider', value: 'gemini' } as any);
      configRepository.findOne.mockResolvedValueOnce(null); // for max_weekly_hours
      configRepository.find.mockResolvedValue([]);

      await service.updateConfig({
        llm_provider: 'self-hosted',
        max_weekly_hours: 35,
      });

      expect(configRepository.save).toHaveBeenCalledTimes(2);
    });

    it('should trigger scheduler update if scheduler_interval is changed', async () => {
      configRepository.findOne.mockResolvedValue(null);
      configRepository.find.mockResolvedValue([]);

      await service.updateConfig({
        scheduler_interval: '0 12 * * *',
      });

      expect(schedulerService.setupScheduler).toHaveBeenCalled();
    });
  });
});
