import { Injectable } from '@nestjs/common';
import { DashboardRepository } from './dashboard.repository';
import { ROLES } from '../../common/constants/roles';

@Injectable()
export class DashboardService {
  constructor(
    private readonly dashboardRepository: DashboardRepository,
  ) { }

  async getAdminDashboard() {
    const totalUsers = await this.dashboardRepository.countTotalUsers();
    const activeUsers = await this.dashboardRepository.countActiveUsers();

    const users = await this.dashboardRepository.findAllUsersWithRolesAndAllocations();

    const now = new Date();

    const employees = users.filter((user) =>
      user.user_roles?.some((ur) =>
        ur.role?.code === ROLES.EMPLOYEE &&
        ur.effective_from <= now &&
        (!ur.effective_to || ur.effective_to >= now)
      )
    );

    const totalEmployees = employees.length;

    const benchEmployees = employees.filter((emp) =>
      !emp.allocations?.some((alloc) => new Date(alloc.to_date) >= now)
    ).length;

    const role_distribution = await this.dashboardRepository.getRoleDistribution(now);
    const department_distribution = await this.dashboardRepository.getDepartmentDistribution();

    return {
      total_users: totalUsers,
      active_users: activeUsers,
      total_employees: totalEmployees,
      bench_employees: benchEmployees,
      system_health: 'Secure',
      role_distribution,
      department_distribution,
    };
  }

  async getManagerDashboard() {
    const now = new Date();
    const users = await this.dashboardRepository.findActiveUsersWithRelations();

    const activeEmployees = users.filter((user) =>
      user.user_roles?.some((ur) =>
        ur.role?.code === ROLES.EMPLOYEE &&
        ur.effective_from <= now &&
        (!ur.effective_to || ur.effective_to >= now)
      )
    );

    const totalActiveStaff = activeEmployees.length;

    const benchEmployees = activeEmployees.filter((emp) =>
      !emp.allocations?.some((alloc) => new Date(alloc.to_date) >= now)
    );
    const benchCount = benchEmployees.length;
    const allocatedCount = totalActiveStaff - benchCount;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeAllocations = await this.dashboardRepository.findActiveAllocations(today);

    let totalUtilization = 0;
    activeAllocations.forEach((alloc) => {
      totalUtilization += Number(alloc.utilization_pct);
    });

    const averageUtilizationPercentage = activeAllocations.length > 0
      ? Math.round(totalUtilization / activeAllocations.length)
      : 0;

    const benchStaff = benchEmployees.map((emp) => {
      return {
        id: emp.id,
        full_name: emp.full_name || '',
        designation: emp.designation || '',
      };
    });

    const formattedActiveAllocations = activeAllocations.map((alloc) => ({
      id: alloc.id,
      employee: { full_name: alloc.user?.full_name || '' },
      project: { project_name: alloc.project?.name || '' },
      utilization_percentage: alloc.utilization_pct,
    }));

    return {
      total_active_staff: totalActiveStaff,
      bench_count: benchCount,
      allocated_count: allocatedCount,
      average_utilization_percentage: averageUtilizationPercentage,
      bench_staff: benchStaff,
      active_allocations: formattedActiveAllocations,
    };
  }
}