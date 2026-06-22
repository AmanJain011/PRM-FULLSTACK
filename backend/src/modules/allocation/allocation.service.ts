import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { User } from '@modules/user/entities/user.entity';
import { Project, ProjectStatus } from '@modules/project/entities/project.entity';
import { CreateAllocationDto } from './dto/create-allocation.dto';
import { SYSTEM_MESSAGES } from '../../common/constants/messages';
import { ROLES } from '../../common/constants/roles';
import { AllocationRepository } from './repositories/allocation.repository';

/**
 * Service managing project allocations and computing corporate dashboard metrics.
 */
@Injectable()
export class AllocationService {
  constructor(
    private readonly allocationRepository: AllocationRepository,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) { }

  /**
   * Allocates a User to a Project.
   * Enforces capacity limits (<100% total allocation) across all dates.
   * 
   * @param createAllocationDto - Allocation boundaries and percentage utilization details
   */
  private validateAllocationDates(from: Date, to: Date): void {
    if (from >= to) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.ALLOCATION_DATE_ORDER);
    }
  }

  private async getAndValidateUser(employeeId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: employeeId },
      relations: { user_roles: { role: true } },
    });

    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(employeeId)));
    }

    if (!user.active) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.ALLOCATION_DEACTIVATED_USER);
    }

    return user;
  }

  private async getAndValidateProject(project_id: number): Promise<Project> {
    const project = await this.projectRepository.findOne({
      where: { id: project_id },
    });

    if (!project) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.PROJECT_NOT_FOUND.replace('{id}', String(project_id)));
    }

    if (project.status === ProjectStatus.ON_HOLD) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.ALLOCATION_PROJECT_ON_HOLD);
    }

    return project;
  }

  private async validateCapacityLimit(
    user_id: number,
    from_date: Date,
    to_date: Date,
    newUtilization: number,
  ): Promise<void> {
    const overlapping = await this.allocationRepository.find({
      where: { user_id: user_id },
    });

    const checkDates: Date[] = [from_date, to_date];
    for (const alloc of overlapping) {
      const aFrom = new Date(alloc.from_date);
      const aTo = new Date(alloc.to_date);

      if (aFrom >= from_date && aFrom <= to_date) {
        checkDates.push(aFrom);
      }

      const dayAfter = new Date(aTo);
      dayAfter.setDate(dayAfter.getDate() + 1);
      if (dayAfter >= from_date && dayAfter <= to_date) {
        checkDates.push(dayAfter);
      }
    }

    const uniqueTimeStamps = Array.from(
      new Set(
        checkDates.map((d) => {
          const midnight = new Date(d);
          midnight.setHours(0, 0, 0, 0);
          return midnight.getTime();
        })
      )
    );

    for (const timeStamp of uniqueTimeStamps) {
      const targetDate = new Date(timeStamp);
      let totalUtilization = newUtilization;

      for (const alloc of overlapping) {
        const aFrom = new Date(alloc.from_date);
        const aTo = new Date(alloc.to_date);
        aFrom.setHours(0, 0, 0, 0);
        aTo.setHours(0, 0, 0, 0);

        if (targetDate >= aFrom && targetDate <= aTo) {
          totalUtilization += Number(alloc.utilization_pct);
        }
      }

      if (totalUtilization > 100) {
        const dateStr = targetDate.toISOString().split('T')[0];
        throw new BadRequestException(
          `Allocation would cause user to exceed 100% capacity (Daily Total: ${totalUtilization}%) on date: ${dateStr}`
        );
      }
    }
  }

  private filterActiveEmployees(users: User[], now: Date): User[] {
    return users.filter((u) => {
      return u.user_roles.some((ur) => {
        return (
          ur.role.code === ROLES.EMPLOYEE &&
          ur.effective_from <= now &&
          (!ur.effective_to || ur.effective_to >= now)
        );
      });
    });
  }

  private filterActiveAllocations(allocations: Allocation[], targetDate: Date): Allocation[] {
    return allocations.filter((alloc) => {
      const aFrom = new Date(alloc.from_date);
      const aTo = new Date(alloc.to_date);
      aFrom.setHours(0, 0, 0, 0);
      aTo.setHours(0, 0, 0, 0);
      return targetDate >= aFrom && targetDate <= aTo && alloc.user?.active;
    });
  }

  private mapBenchEmployees(employees: User[], allocatedUserIds: Set<number>): any[] {
    return employees
      .filter((employee) => !allocatedUserIds.has(employee.id))
      .map((employee) => ({
        id: employee.id,
        full_name: employee.full_name || employee.username,
        email: employee.email,
        department: employee.user_departments[0]?.department?.name || 'N/A',
        designation: employee.designation || 'N/A',
        skills: employee.user_skills.map((us) => ({
          skill_name: us.skill.name,
          proficiency_level: us.proficiency_level,
        })),
      }));
  }

  private computeAverageUtilization(employees: User[], activeAllocations: Allocation[]): number {
    if (employees.length === 0) return 0;

    let totalUtilizationSum = 0;
    for (const emp of employees) {
      let empUtilization = 0;
      for (const alloc of activeAllocations) {
        if (alloc.user_id === emp.id) {
          empUtilization += Number(alloc.utilization_pct);
        }
      }
      totalUtilizationSum += empUtilization;
    }

    return Math.round(totalUtilizationSum / employees.length);
  }

  /**
   * Allocates a User to a Project.
   * Enforces capacity limits (<100% total allocation) across all dates.
   * 
   * @param createAllocationDto - Allocation boundaries and percentage utilization details
   * @returns Saved allocation entity
   */
  async create(createAllocationDto: CreateAllocationDto): Promise<Allocation> {
    const from_date = new Date(createAllocationDto.from_date);
    const to_date = new Date(createAllocationDto.to_date);

    this.validateAllocationDates(from_date, to_date);

    const user = await this.getAndValidateUser(createAllocationDto.employee_id);
    await this.getAndValidateProject(createAllocationDto.project_id);

    await this.validateCapacityLimit(
      user.id,
      from_date,
      to_date,
      createAllocationDto.utilisation_percentage,
    );

    const allocation = new Allocation();
    allocation.user_id = createAllocationDto.employee_id;
    allocation.project_id = createAllocationDto.project_id;
    allocation.utilization_pct = createAllocationDto.utilisation_percentage;
    allocation.from_date = from_date;
    allocation.to_date = to_date;

    return this.allocationRepository.save(allocation);
  }

  /**
   * Ends a Project allocation.
   * 
   * @param id - Allocation ID
   * @returns Message indicating success
   */
  async endAllocation(id: number): Promise<{ message: string }> {
    const allocation = await this.allocationRepository.findOneById(id);

    if (!allocation) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.ALLOCATION_NOT_FOUND);
    }

    allocation.to_date = new Date();
    await this.allocationRepository.save(allocation);

    return { message: 'Allocation ended successfully as of today' };
  }

  /**
   * Aggregates stats for the manager dashboard.
   * 
   * @returns Dynamic statistics and allocation lists for the dashboard
   */
  async getDashboard(): Promise<any> {
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const allUsers = await this.userRepository.find({
      relations: {
        user_roles: { role: true },
        user_departments: { department: true },
        user_skills: { skill: true },
        allocations: true,
      },
      where: { active: true },
    });

    const employees = this.filterActiveEmployees(allUsers, now);

    const activeAllocationsList = await this.allocationRepository.find({
      relations: {
        user: true,
        project: true,
      },
      order: { id: 'ASC' },
    });

    const activeAllocations = this.filterActiveAllocations(activeAllocationsList, today);
    const allocatedUserIds = new Set(activeAllocations.map((allocation) => allocation.user_id));

    const allocatedEmployeesCount = employees.filter((employee) => allocatedUserIds.has(employee.id)).length;
    const benchEmployeesCount = employees.filter((employee) => !allocatedUserIds.has(employee.id)).length;
    const benchList = this.mapBenchEmployees(employees, allocatedUserIds);

    const activeProjectsCount = await this.projectRepository.count({
      where: { status: ProjectStatus.ACTIVE },
    });

    const averageUtilization = this.computeAverageUtilization(employees, activeAllocations);

    return {
      totalEmployees: employees.length,
      allocatedEmployees: allocatedEmployeesCount,
      benchEmployees: benchEmployeesCount,
      benchList,
      activeAllocations: activeAllocations.map((alloc) => ({
        id: alloc.id,
        employee_id: alloc.user_id,
        employee_name: alloc.user?.full_name || alloc.user?.username || 'N/A',
        project_id: alloc.project_id,
        project_name: alloc.project?.name || 'N/A',
        utilisation_percentage: Number(alloc.utilization_pct),
        from_date: alloc.from_date,
        to_date: alloc.to_date,
      })),
      stats: {
        averageUtilisation: averageUtilization,
        activeProjectsCount,
      },
    };
  }
}
