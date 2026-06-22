import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from '../../../../src/modules/dashboard/dashboard.service';
import { DashboardRepository } from '../../../../src/modules/dashboard/dashboard.repository';

describe('DashboardService', () => {
  let service: DashboardService;
  let repository: jest.Mocked<DashboardRepository>;

  const mockDashboardRepository = {
    countTotalUsers: jest.fn(),
    countActiveUsers: jest.fn(),
    findAllUsersWithRolesAndAllocations: jest.fn(),
    getRoleDistribution: jest.fn(),
    getDepartmentDistribution: jest.fn(),
    findActiveUsersWithRelations: jest.fn(),
    findActiveAllocations: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: DashboardRepository,
          useValue: mockDashboardRepository,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
    repository = module.get(DashboardRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAdminDashboard', () => {
    it('should aggregate metrics correctly', async () => {
      repository.countTotalUsers.mockResolvedValue(10);
      repository.countActiveUsers.mockResolvedValue(8);
      repository.findAllUsersWithRolesAndAllocations.mockResolvedValue([
        {
          id: 1,
          user_roles: [
            {
              role: { code: 'EMPLOYEE' },
              effective_from: new Date('2020-01-01'),
              effective_to: null,
            },
          ],
          allocations: [
            { to_date: new Date('2030-01-01') },
          ],
        },
        {
          id: 2,
          user_roles: [
            {
              role: { code: 'EMPLOYEE' },
              effective_from: new Date('2020-01-01'),
              effective_to: null,
            },
          ],
          allocations: [],
        },
      ] as any);
      repository.getRoleDistribution.mockResolvedValue([{ role: 'EMPLOYEE', count: 2 }]);
      repository.getDepartmentDistribution.mockResolvedValue([{ department: 'Engineering', count: 2 }]);

      const metrics = await service.getAdminDashboard();

      expect(metrics.total_users).toBe(10);
      expect(metrics.active_users).toBe(8);
      expect(metrics.total_employees).toBe(2);
      expect(metrics.bench_employees).toBe(1);
    });
  });

  describe('getManagerDashboard', () => {
    it('should calculate utilization and staff breakdown correctly', async () => {
      repository.findActiveUsersWithRelations.mockResolvedValue([
        {
          id: 1,
          full_name: 'Karan Patel',
          designation: 'Engineer',
          user_roles: [
            {
              role: { code: 'EMPLOYEE' },
              effective_from: new Date('2020-01-01'),
              effective_to: null,
            },
          ],
          allocations: [],
        },
      ] as any);
      repository.findActiveAllocations.mockResolvedValue([
        {
          id: 1,
          utilization_pct: 80,
          user: { full_name: 'Karan Patel' },
          project: { name: 'PRM' },
        },
      ] as any);

      const metrics = await service.getManagerDashboard();

      expect(metrics.total_active_staff).toBe(1);
      expect(metrics.bench_count).toBe(1);
      expect(metrics.average_utilization_percentage).toBe(80);
      expect(metrics.bench_staff[0].full_name).toBe('Karan Patel');
    });
  });
});
