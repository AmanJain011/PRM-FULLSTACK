import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project, ProjectStatus } from '@modules/project/entities/project.entity';
import { User } from '@modules/user/entities/user.entity';
import { Milestone, MilestoneStatus } from '@modules/project/entities/milestone.entity';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { SystemConfigService } from '../system-config/system-config.service';
import { SYSTEM_MESSAGES } from '../../common/constants/messages';
import { ROLES } from '../../common/constants/roles';
import { PROJECT_HEALTH, ProjectHealthStatus } from '../../common/constants/statuses';
import { APP_CONFIG } from '../../common/constants/config';
import { ProjectRepository } from './repositories/project.repository';
import { MilestoneRepository } from './repositories/milestone.repository';

/**
 * Service managing Project records, milestones, member allocations,
 * and computing dynamic real-time health indexes.
 */
@Injectable()
export class ProjectService {
  private readonly logger = new Logger(ProjectService.name);

  constructor(
    private readonly projectRepository: ProjectRepository,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly milestoneRepository: MilestoneRepository,
    @InjectRepository(Timesheet)
    private readonly timesheetRepository: Repository<Timesheet>,
    @InjectRepository(Allocation)
    private readonly allocationRepository: Repository<Allocation>,
    private readonly systemConfigService: SystemConfigService,
  ) { }

  /**
   * Helper to dynamically auto-generate a project code (slug) based on its name.
   */
  private generateProjectCode(name: string): string {
    const cleanName = name.replace(/[^allocation-zA-Z0-9 ]/g, '').toUpperCase();
    const words = cleanName.split(' ').filter(word => word.length > 0);
    let code = words.map(word => word.charAt(0)).join('');
    if (code.length < 3) {
      code = cleanName.slice(0, 3).padEnd(3, 'X');
    }
    const randNum = Math.floor(1000 + Math.random() * 9000);
    return `${code}-${randNum}`;
  }

  /**
   * Creates a new Project and assigns its manager.
   * 
   * @param createProjectDto - Payload for creating project
   * @returns Saved project entity
   */
  async create(createProjectDto: CreateProjectDto): Promise<Project> {
    const start_date = new Date(createProjectDto.start_date);
    const end_date = new Date(createProjectDto.end_date);

    if (start_date >= end_date) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.PROJECT_DATE_ORDER);
    }

    let manager: User | null = null;
    if (createProjectDto.manager_id) {
      manager = await this.userRepository.findOne({
        where: { id: createProjectDto.manager_id },
        relations: { user_roles: { role: true } },
      });

      if (!manager) {
        throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(createProjectDto.manager_id)));
      }

      const hasManagerRole = manager.user_roles.some(ur =>
        ur.role.code === ROLES.MANAGER || ur.role.code === ROLES.ADMIN
      );
      if (!hasManagerRole) {
        throw new BadRequestException(SYSTEM_MESSAGES.ERROR.MANAGER_ROLE_REQUIRED);
      }
    }

    const project = new Project();
    project.code = this.generateProjectCode(createProjectDto.name);
    project.name = createProjectDto.name;
    project.description = createProjectDto.description || '';
    project.start_date = start_date;
    project.end_date = end_date;
    project.status = createProjectDto.status;
    if (manager) {
      project.manager_user_id = manager.id;
    }

    const savedProject = await this.projectRepository.save(project);

    if (manager) {
      const percentage = createProjectDto.manager_allocation_percentage || 10;
      await this.ensureManagerAllocation(
        manager.id,
        savedProject.id,
        savedProject.start_date,
        savedProject.end_date!,
        percentage
      );
    }

    return savedProject;
  }

  /**
   * Updates an existing Project.
   * 
   * @param id - Project ID to update
   * @param updateProjectDto - Updated project properties
   * @returns Saved project entity
   */
  async updateProject(id: number, updateProjectDto: UpdateProjectDto): Promise<Project> {
    const project = await this.projectRepository.findOneById(id);
    if (!project) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.PROJECT_NOT_FOUND.replace('{id}', String(id)));
    }

    const oldManagerId = project.manager_user_id;

    if (updateProjectDto.name !== undefined) {
      project.name = updateProjectDto.name;
    }
    if (updateProjectDto.description !== undefined) {
      project.description = updateProjectDto.description;
    }
    if (updateProjectDto.status !== undefined) {
      project.status = updateProjectDto.status;
    }

    let start_date = project.start_date;
    let end_date = project.end_date || new Date();

    if (updateProjectDto.start_date !== undefined) {
      start_date = new Date(updateProjectDto.start_date);
      project.start_date = start_date;
    }
    if (updateProjectDto.end_date !== undefined) {
      end_date = new Date(updateProjectDto.end_date);
      project.end_date = end_date;
    }

    if (start_date >= end_date) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.PROJECT_DATE_ORDER);
    }

    if (updateProjectDto.manager_id !== undefined) {
      const manager = await this.userRepository.findOne({
        where: { id: updateProjectDto.manager_id },
        relations: { user_roles: { role: true } },
      });

      if (!manager) {
        throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(updateProjectDto.manager_id)));
      }

      const hasManagerRole = manager.user_roles.some(ur =>
        ur.role.code === ROLES.MANAGER || ur.role.code === ROLES.ADMIN
      );
      if (!hasManagerRole) {
        throw new BadRequestException(SYSTEM_MESSAGES.ERROR.MANAGER_ROLE_REQUIRED);
      }
      project.manager_user_id = manager.id;
    }

    const savedProject = await this.projectRepository.save(project);

    if (updateProjectDto.manager_id !== undefined && oldManagerId && Number(oldManagerId) !== Number(savedProject.manager_user_id)) {
      await this.allocationRepository.delete({
        user_id: oldManagerId,
        'project_id': savedProject.id,
      });
    }

    if (savedProject.manager_user_id) {
      const percentage = updateProjectDto.manager_allocation_percentage || 10;
      await this.ensureManagerAllocation(
        savedProject.manager_user_id,
        savedProject.id,
        savedProject.start_date,
        savedProject.end_date!,
        percentage
      );
    }

    return savedProject;
  }

  /**
   * Internal helper allocating bandwidth for assigned project managers.
   * 
   * @param manager_user_id - User ID of the manager
   * @param project_id - Project ID
   * @param start_date - Start date of the project
   * @param end_date - End date of the project
   * @param percentage - Allocation utilization percentage
   */
  private async ensureManagerAllocation(
    manager_user_id: number,
    project_id: number,
    start_date: Date,
    end_date: Date | null,
    percentage: number,
  ) {
    let allocation = await this.allocationRepository.findOne({
      where: { user_id: manager_user_id, 'project_id': project_id },
    });

    const finalEndDate = end_date || new Date(start_date.getTime() + 365 * 24 * 60 * 60 * 1000);

    if (allocation) {
      allocation.from_date = start_date;
      allocation.to_date = finalEndDate;
      allocation.utilization_pct = percentage;
      await this.allocationRepository.save(allocation);
    } else {
      allocation = new Allocation();
      allocation.user_id = manager_user_id;
      allocation.project_id = project_id;
      allocation.utilization_pct = percentage;
      allocation.from_date = start_date;
      allocation.to_date = finalEndDate;
      await this.allocationRepository.save(allocation);
    }
  }

  /**
   * Helper to consistently format project DB entities with health status to standard DTOs.
   * 
   * @param project - Project entity record
   * @param health - Computed health details
   * @returns Formatted project object
   */
  formatProject(project: Project, health: any): any {
    return {
      id: Number(project.id),
      name: project.name,
      manager: project.manager || null,

      'project_id': Number(project.id),
      'project_name': project.name,
      'description': project.description,
      'start_date': project.start_date,
      'end_date': project.end_date,
      'status': project.status,
      'manager_id': project.manager_user_id ? Number(project.manager_user_id) : null,
      'manager_name': project.manager?.username || 'N/A',
      'milestones': project.milestones || [],
      'milestone_count': project.milestones?.length || 0,
      'allocations': (project.allocations || []).map((allocation) => ({
        id: Number(allocation.id),
        'employee_id': Number(allocation.user_id),
        'employee_name': allocation.user?.full_name || 'N/A',
        'utilisation_percentage': Number(allocation.utilization_pct),
        'from_date': allocation.from_date,
        'to_date': allocation.to_date,
      })),
      ...health,
    };
  }

  /**
   * Retrieves all Projects mapped to formatted DTOs.
   * 
   * @returns Formatted project array
   */
  async findAll(): Promise<any[]> {
    const projects = await this.projectRepository.findAll();

    const results: any[] = [];
    for (const project of projects) {
      const health = await this.computeProjectHealth(project);
      results.push(this.formatProject(project, health));
    }
    return results;
  }

  /**
   * Fetches detailed data for a specific Project ID.
   * Restricts Managers to only view projects they directly manage (Admins can view any).
   * 
   * @param id - Project ID
   * @param user - Requesting user profile details
   * @returns Formatted detailed project object
   */
  async findOne(id: number, user?: any): Promise<any> {
    const project = await this.projectRepository.findOneWithRelations(id);

    if (!project) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.PROJECT_NOT_FOUND.replace('{id}', String(id)));
    }

    if (user && user.role !== ROLES.ADMIN && Number(project.manager_user_id) !== Number(user.id)) {
      throw new ForbiddenException('You are not authorized to view this project.');
    }

    const health = await this.computeProjectHealth(project);
    return this.formatProject(project, health);
  }

  /**
   * Adds a Milestone to a Project.
   * 
   * @param id - Project ID
   * @param createMilestoneDto - Payload for milestone creation
   * @returns Saved milestone entity
   */
  async addMilestone(id: number, createMilestoneDto: CreateMilestoneDto): Promise<Milestone> {
    const project = await this.projectRepository.findOneById(id);
    if (!project) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.PROJECT_NOT_FOUND.replace('{id}', String(id)));
    }

    const due_date = new Date(createMilestoneDto.due_date);
    const pStart = new Date(project.start_date);
    const pEnd = project.end_date ? new Date(project.end_date) : new Date();

    due_date.setHours(0, 0, 0, 0);
    pStart.setHours(0, 0, 0, 0);
    pEnd.setHours(0, 0, 0, 0);

    if (due_date < pStart || (project.end_date && due_date > pEnd)) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.MILESTONE_DATE_OUT_OF_BOUNDS);
    }

    const milestone = new Milestone();
    milestone.project_id = id;
    milestone.title = createMilestoneDto.title;
    milestone.due_date = new Date(createMilestoneDto.due_date);
    milestone.status = createMilestoneDto.status;
    milestone.story_points = 0;

    return this.milestoneRepository.save(milestone);
  }

  /**
   * Updates a milestone under a project.
   * 
   * @param id - Project ID context
   * @param milestoneId - Milestone ID to update
   * @param updateMilestoneDto - Updated milestone attributes
   * @returns Saved milestone entity
   */
  async updateMilestone(
    id: number,
    milestoneId: number,
    updateMilestoneDto: UpdateMilestoneDto,
  ): Promise<Milestone> {
    const project = await this.projectRepository.findOneById(id);
    if (!project) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.PROJECT_NOT_FOUND.replace('{id}', String(id)));
    }

    const milestone = await this.milestoneRepository.findOneByIdAndProjectId(milestoneId, id);

    if (!milestone) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.MILESTONE_NOT_FOUND);
    }

    if (updateMilestoneDto.title !== undefined) {
      milestone.title = updateMilestoneDto.title;
    }

    if (updateMilestoneDto.status !== undefined) {
      milestone.status = updateMilestoneDto.status;
    }

    if (updateMilestoneDto.due_date !== undefined) {
      const due_date = new Date(updateMilestoneDto.due_date);
      const pStart = new Date(project.start_date);
      const pEnd = project.end_date ? new Date(project.end_date) : new Date();

      due_date.setHours(0, 0, 0, 0);
      pStart.setHours(0, 0, 0, 0);
      pEnd.setHours(0, 0, 0, 0);

      if (due_date < pStart || (project.end_date && due_date > pEnd)) {
        throw new BadRequestException(SYSTEM_MESSAGES.ERROR.MILESTONE_DATE_OUT_OF_BOUNDS);
      }

      milestone.due_date = new Date(updateMilestoneDto.due_date);
    }

    return this.milestoneRepository.save(milestone);
  }

  /**
   * Queries projects assigned to a Manager, attaching computed Health status and warnings.
   * 
   * @param manager_user_id - User ID of the manager
   * @param role - User role string
   * @returns Formatted projects with health metrics list
   */
  async getManagerProjects(manager_user_id: number, role: string): Promise<any[]> {
    const projects = await this.projectRepository.findManagerProjects(
      role !== ROLES.ADMIN ? manager_user_id : undefined
    );
    const results: any[] = [];

    for (const project of projects) {
      const health = await this.computeProjectHealth(project);
      results.push(this.formatProject(project, health));
    }

    return results;
  }

  /**
   * Evaluates project statistics dynamically, computing health metrics.
   * 
   * @param project - Project entity record
   * @returns Health status and warnings details
   */
  async computeProjectHealth(project: Project): Promise<{
    health_status: ProjectHealthStatus;
    milestoneWarnings: string[];
    timesheetWarnings: string[];
  }> {
    this.logger.log(`Dynamically computing health status for project ID ${project.id} ("${project.name}")`);

    const milestoneWarnings: string[] = [];
    const timesheetWarnings: string[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (project.milestones && project.milestones.length > 0) {
      for (const milestone of project.milestones) {
        const mDueDate = new Date(milestone.due_date);
        mDueDate.setHours(0, 0, 0, 0);

        if (mDueDate < today && milestone.status !== MilestoneStatus.DONE) {
          const mDateStr = mDueDate.toISOString().split('T')[0];
          milestoneWarnings.push(
            `Milestone "${milestone.title}" is overdue since ${mDateStr} (Status: ${milestone.status})`,
          );
        }
      }
    }

    const config = await this.systemConfigService.getConfig();
    const maxWeeklyHours = config.max_weekly_hours || APP_CONFIG.DEFAULT_MAX_WEEKLY_HOURS;

    const dayOfWeek = today.getDay();
    const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek + 6;
    const lastMonday = new Date(today);
    lastMonday.setDate(today.getDate() - daysToSubtract);
    lastMonday.setHours(0, 0, 0, 0);

    const lastSunday = new Date(lastMonday);
    lastSunday.setDate(lastSunday.getDate() + 6);
    lastSunday.setHours(23, 59, 59, 999);

    if (project.allocations && project.allocations.length > 0) {
      for (const allocation of project.allocations) {
        const aFrom = new Date(allocation.from_date);
        const aTo = new Date(allocation.to_date);

        if (aFrom <= lastSunday && aTo >= lastMonday) {
          const expectedHours = (Number(allocation.utilization_pct) / 100) * maxWeeklyHours;

          const timesheet = await this.timesheetRepository.findOne({
            where: {
              user_id: allocation.user_id,
              week_start: lastMonday,
            },
            relations: { entries: true },
          });

          let loggedHours = 0;
          if (timesheet && timesheet.entries) {
            const projectEntries = timesheet.entries.filter(
              (entry) => Number(entry.project_id) === Number(project.id),
            );
            for (const entry of projectEntries) {
              loggedHours += Number(entry.hours);
            }
          }

          if (loggedHours < expectedHours) {
            const empName = allocation.user?.full_name || `User #${allocation.user_id}`;
            const lastMondayStr = lastMonday.toISOString().split('T')[0];
            timesheetWarnings.push(
              `${empName} logged insufficient hours last week (logged: ${loggedHours}h, expected: ${expectedHours}h based on ${allocation.utilization_pct}% allocation) for week starting ${lastMondayStr}`,
            );
          }
        }
      }
    }

    let health_status: ProjectHealthStatus = PROJECT_HEALTH.ON_TRACK;
    if (milestoneWarnings.length > 0) {
      health_status = PROJECT_HEALTH.AT_RISK;
    } else if (timesheetWarnings.length > 0) {
      health_status = PROJECT_HEALTH.ATTENTION;
    }

    return {
      health_status,
      milestoneWarnings,
      timesheetWarnings,
    };
  }
}
