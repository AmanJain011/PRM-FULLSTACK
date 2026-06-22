import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Timesheet, TimesheetStatus } from '@modules/timesheet/entities/timesheet.entity';
import { TimesheetEntry } from '@modules/timesheet/entities/timesheet-entry.entity';
import { ActivityTag } from '@modules/timesheet/entities/activity-tag.entity';
import { EntryActivityTag } from '@modules/timesheet/entities/entry-activity-tag.entity';
import { User } from '@modules/user/entities/user.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Project } from '@modules/project/entities/project.entity';
import { SubmitTimesheetDto } from './dto/submit-timesheet.dto';
import { SystemConfigService } from '../system-config/system-config.service';
import { SYSTEM_MESSAGES } from '../../common/constants/messages';
import { APP_CONFIG } from '../../common/constants/config';
import { ROLES } from '../../common/constants/roles';

/**
 * Service managing timesheet logging, approvals, and dynamic activity tag mappings.
 */
@Injectable()
export class TimesheetService {
  private readonly logger = new Logger(TimesheetService.name);

  constructor(
    @InjectRepository(Timesheet)
    private readonly timesheetRepository: Repository<Timesheet>,
    @InjectRepository(TimesheetEntry)
    private readonly entryRepository: Repository<TimesheetEntry>,
    @InjectRepository(ActivityTag)
    private readonly tagRepository: Repository<ActivityTag>,
    @InjectRepository(EntryActivityTag)
    private readonly entryTagRepository: Repository<EntryActivityTag>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Allocation)
    private readonly allocationRepository: Repository<Allocation>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    private readonly systemConfigService: SystemConfigService,
  ) { }

  /**
   * Fetches active project allocations for a User in a target week.
   */
  async getMyAllocations(user_id: number, weekStartDateStr: string): Promise<any[]> {
    this.logger.log(`Fetching allocations for user ID ${user_id} and week start date ${weekStartDateStr}`);

    const user = await this.userRepository.findOne({ where: { id: user_id } });
    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(user_id)));
    }

    const week_start = new Date(weekStartDateStr);
    if (isNaN(week_start.getTime())) {
      throw new BadRequestException('Invalid week start date format');
    }

    if (week_start.getUTCDay() !== 1) {
      throw new BadRequestException('Week start date must represent a Monday');
    }

    const weekEnd = new Date(week_start);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    weekEnd.setUTCHours(23, 59, 59, 999);

    const allocations = await this.allocationRepository.find({
      where: { user_id: user_id },
      relations: { project: true },
    });

    const activeInWeek = allocations.filter((alloc) => {
      const aFrom = new Date(alloc.from_date);
      const aTo = new Date(alloc.to_date);
      return aFrom <= weekEnd && aTo >= week_start;
    });

    const config = await this.systemConfigService.getConfig();
    const maxWeeklyHours = config.max_weekly_hours || APP_CONFIG.DEFAULT_MAX_WEEKLY_HOURS;

    return activeInWeek.map((alloc) => ({
      allocation_id: alloc.id,
      project_id: alloc.project_id,
      project_name: alloc.project?.name || 'N/A',
      utilisation_percentage: Number(alloc.utilization_pct),
      from_date: alloc.from_date,
      to_date: alloc.to_date,
      max_hours_allowed: (Number(alloc.utilization_pct) / 100) * maxWeeklyHours,
    }));
  }

  /**
   * Logs a weekly timesheet check, saving header, entries, and activity tags.
   */
  async submitTimesheet(user_id: number, submitTimesheetDto: SubmitTimesheetDto): Promise<any> {
    this.logger.log(`Submitting timesheet for user ID ${user_id} on week starting ${submitTimesheetDto.week_start_date}`);

    const user = await this.userRepository.findOne({ where: { id: user_id } });
    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(user_id)));
    }

    if (user.timesheet_frozen) {
      throw new BadRequestException(
        'Your timesheet submission access has been frozen. Please contact your reporting manager to restore access.',
      );
    }

    const week_start = new Date(submitTimesheetDto.week_start_date);
    if (isNaN(week_start.getTime())) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.INVALID_WEEK_START_DATE_FORMAT);
    }

    if (week_start.getUTCDay() !== 1) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.WEEK_START_MUST_BE_MONDAY);
    }

    const today = new Date();
    today.setUTCHours(23, 59, 59, 999);
    if (week_start > today) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.NO_FUTURE_TIMESHEETS);
    }

    const targetMonday = new Date(week_start);
    targetMonday.setUTCHours(0, 0, 0, 0);

    const existing = await this.timesheetRepository.findOne({
      where: {
        user_id: user_id,
        week_start: targetMonday,
      },
    });
    if (existing) {
      throw new ConflictException(SYSTEM_MESSAGES.ERROR.TIMESHEET_DUPLICATE);
    }

    const config = await this.systemConfigService.getConfig();
    const maxWeeklyHours = config.max_weekly_hours || APP_CONFIG.DEFAULT_MAX_WEEKLY_HOURS;

    let totalWeeklyHours = 0;
    for (const entryDto of submitTimesheetDto.entries) {
      totalWeeklyHours += entryDto.hours_worked;
    }
    if (totalWeeklyHours > maxWeeklyHours) {
      throw new BadRequestException(
        SYSTEM_MESSAGES.ERROR.WEEKLY_HOURS_EXCEEDED
          .replace('{max}', String(maxWeeklyHours))
          .replace('{actual}', String(totalWeeklyHours))
      );
    }

    const weekEnd = new Date(targetMonday);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    weekEnd.setUTCHours(23, 59, 59, 999);

    const allocations = await this.allocationRepository.find({
      where: { user_id: user_id },
    });

    const activeAllocations = allocations.filter((alloc) => {
      const aFrom = new Date(alloc.from_date);
      const aTo = new Date(alloc.to_date);
      return aFrom <= weekEnd && aTo >= targetMonday;
    });

    for (const entryDto of submitTimesheetDto.entries) {
      const matchingAlloc = activeAllocations.find(
        (alloc) => Number(alloc.project_id) === Number(entryDto.project_id)
      );

      if (!matchingAlloc) {
        throw new BadRequestException(
          `Cannot log hours for project with ID ${entryDto.project_id}. You do not have an active allocation for this project.`
        );
      }

      const maxHoursAllowed = (Number(matchingAlloc.utilization_pct) / 100) * maxWeeklyHours;
      if (entryDto.hours_worked > maxHoursAllowed) {
        throw new BadRequestException(
          `Logged hours (${entryDto.hours_worked} hrs) exceed allocated utilization limit of ${maxHoursAllowed} hours for project ID ${entryDto.project_id}`
        );
      }
    }

    const timesheet = new Timesheet();
    timesheet.user_id = user_id;
    timesheet.week_start = targetMonday;
    timesheet.total_hours = totalWeeklyHours;
    timesheet.status = TimesheetStatus.SUBMITTED;

    const savedTimesheet = await this.timesheetRepository.save(timesheet);

    for (const entryDto of submitTimesheetDto.entries) {
      const entry = new TimesheetEntry();
      entry.timesheet_id = savedTimesheet.id;
      entry.project_id = entryDto.project_id;
      entry.hours = entryDto.hours_worked;
      entry.description = entryDto.description || '';

      const savedEntry = await this.entryRepository.save(entry);

      if (entryDto.activity_tags && entryDto.activity_tags.length > 0) {
        for (const tagName of entryDto.activity_tags) {
          const cleanName = tagName.trim().toLowerCase();
          let tag = await this.tagRepository.findOne({
            where: { name: cleanName },
          });

          if (!tag) {
            tag = new ActivityTag();
            tag.name = cleanName;
            tag = await this.tagRepository.save(tag);
          }

          const entryTag = new EntryActivityTag();
          entryTag.entry_id = savedEntry.id;
          entryTag.activity_tag_id = tag.id;
          await this.entryTagRepository.save(entryTag);
        }
      }
    }

    return this.findDetailedTimesheet(savedTimesheet.id);
  }

  /**
   * Helper to retrieve details of a timesheet formatted for frontend compatibility.
   */
  private async findDetailedTimesheet(timesheet_id: number): Promise<any> {
    const timesheet = await this.timesheetRepository.findOne({
      where: { id: timesheet_id },
      relations: {
        user: true,
        entries: {
          project: true,
          entry_activity_tags: {
            activity_tag: true,
          },
        },
      },
    });

    if (!timesheet) return null;

    return this.mapTimesheetForFrontend(timesheet);
  }

  /**
   * Maps dynamic database structures into legacy employee formats for UI rendering.
   */
  private mapTimesheetForFrontend(ts: Timesheet): any {
    return {
      id: ts.id,
      employee_id: ts.user_id,
      week_start_date: ts.week_start,
      status: ts.status,
      total_hours: Number(ts.total_hours),
      employee: {
        id: ts.user_id,
        full_name: ts.user?.full_name || ts.user?.username || 'N/A',
        email: ts.user?.email || '',
        designation: ts.user?.designation || '',
      },
      entries: ts.entries.map((entry) => ({
        id: entry.id,
        timesheet_id: entry.timesheet_id,
        project_id: entry.project_id,
        project_name: entry.project?.name || 'N/A',
        hours_worked: Number(entry.hours),
        description: entry.description,
        activity_tags: entry.entry_activity_tags?.map((eat) => ({
          id: eat.activity_tag_id,
          tag_name: eat.activity_tag?.name || '',
        })) || [],
      })),
    };
  }

  /**
   * Queries historical logs of the logged in user.
   */
  async getMyTimesheets(user_id: number): Promise<any[]> {
    const timesheets = await this.timesheetRepository.find({
      where: { user_id: user_id },
      relations: {
        user: true,
        entries: {
          project: true,
          entry_activity_tags: {
            activity_tag: true,
          },
        },
      },
      order: { week_start: 'DESC' },
    });

    return timesheets.map((ts) => this.mapTimesheetForFrontend(ts));
  }

  /**
   * Queries list of team timesheets for management approvals.
   */
  async getManagerTimesheets(
    user: any,
    filters: { week_start_date?: string; employee_id?: number },
  ): Promise<any[]> {
    const findOptions: any = {
      relations: {
        user: true,
        entries: {
          project: true,
          entry_activity_tags: {
            activity_tag: true,
          },
        },
      },
      order: { week_start: 'DESC' },
      where: {},
    };

    if (filters.employee_id) {
      findOptions.where.user_id = filters.employee_id;
    }

    if (filters.week_start_date) {
      const parts = filters.week_start_date.split('T')[0].split('-');
      if (parts.length === 3) {
        const filterMonday = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0, 0));
        const startRange = new Date(filterMonday);
        startRange.setUTCDate(startRange.getUTCDate() - 3);
        const endRange = new Date(filterMonday);
        endRange.setUTCDate(endRange.getUTCDate() + 3);
        endRange.setUTCHours(23, 59, 59, 999);
        findOptions.where.week_start = Between(startRange, endRange);
      }
    }

    if (user.role !== ROLES.ADMIN) {
      findOptions.where.entries = {
        project: {
          manager_user_id: user.id,
        },
      };
    }

    const timesheets = await this.timesheetRepository.find(findOptions);
    return timesheets.map((ts) => this.mapTimesheetForFrontend(ts));
  }

  /**
   * Approves a timesheet.
   */
  async approveTimesheet(user: any, id: number): Promise<any> {
    const timesheet = await this.timesheetRepository.findOne({
      where: { id },
      relations: {
        entries: {
          project: true,
        },
      },
    });

    if (!timesheet) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.TIMESHEET_NOT_FOUND);
    }

    if (timesheet.status === TimesheetStatus.APPROVED) {
      throw new BadRequestException(SYSTEM_MESSAGES.ERROR.TIMESHEET_ALREADY_APPROVED);
    }

    if (user.role !== ROLES.ADMIN) {
      const isAuthorized = timesheet.entries.some(
        (entry) => entry.project && Number(entry.project.manager_user_id) === Number(user.id)
      );
      if (!isAuthorized) {
        throw new BadRequestException("You are not authorized to approve timesheets for other managers' projects.");
      }
    }

    timesheet.status = TimesheetStatus.APPROVED;
    const saved = await this.timesheetRepository.save(timesheet);
    return this.findDetailedTimesheet(saved.id);
  }
}
