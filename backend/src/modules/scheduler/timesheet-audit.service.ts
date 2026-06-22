import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@modules/user/entities/user.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Timesheet, TimesheetStatus } from '@modules/timesheet/entities/timesheet.entity';
import { EmailService } from '../../core/email/email.service';
import { ROLES } from '../../common/constants/roles';

const AUDIT_DAYS = {
  TUESDAY_REMINDER: 2,
  WEDNESDAY_REMINDER: 3,
  THURSDAY_FREEZE: 4,
} as const;

const REMINDER_NUMBERS = {
  FIRST: 1,
  SECOND: 2,
} as const;

const AUDIT_BATCH_SIZE = 50;

@Injectable()
export class TimesheetAuditService {
  private readonly logger = new Logger(TimesheetAuditService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Allocation)
    private readonly allocationRepository: Repository<Allocation>,
    @InjectRepository(Timesheet)
    private readonly timesheetRepository: Repository<Timesheet>,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Audits active employees who missed logging last week's timesheet.
   * Sends Reminder 1 (Tue), Reminder 2 (Wed), or Freezes access (Thu).
   */
  async runTimesheetRemindersAndFreezes(): Promise<void> {
    const currentDate = new Date();
    const currentDayOfWeek = currentDate.getDay();

    const allowedAuditDays: number[] = [
      AUDIT_DAYS.TUESDAY_REMINDER,
      AUDIT_DAYS.WEDNESDAY_REMINDER,
      AUDIT_DAYS.THURSDAY_FREEZE,
    ];

    if (!allowedAuditDays.includes(currentDayOfWeek)) {
      this.logger.log(`Today is day ${currentDayOfWeek} of the week. Skipping timesheet reminder and freeze audit.`);
      return;
    }

    this.logger.log(`Running timesheet reminder and freeze audit. Day of week: ${currentDayOfWeek}`);

    const { previousMondayDate, previousSundayDate, previousMondayString } = this.calculateLastWeekRange(currentDate, currentDayOfWeek);
    this.logger.log(`Auditing timesheet submissions for week starting: ${previousMondayString}`);

    let batchOffset = 0;
    let hasMoreRecords = true;

    while (hasMoreRecords) {
      const employeeBatch = await this.userRepository.find({
        relations: {
          user_roles: { role: true },
          reporting_manager: true,
        },
        where: { active: true },
        order: { id: 'ASC' },
        take: AUDIT_BATCH_SIZE,
        skip: batchOffset,
      });

      if (employeeBatch.length === 0) {
        hasMoreRecords = false;
        break;
      }

      const activeEmployeeUsers = employeeBatch.filter((employee) =>
        employee.user_roles.some((userRole) => userRole.role.code === ROLES.EMPLOYEE)
      );

      this.logger.log(`Auditing ${activeEmployeeUsers.length} active employee profiles in current batch (skip: ${batchOffset}).`);

      for (const employee of activeEmployeeUsers) {
        await this.auditEmployee(employee, previousMondayDate, previousSundayDate, previousMondayString, currentDayOfWeek);
      }

      batchOffset += AUDIT_BATCH_SIZE;

      /** Yield control back to Node.js event loop */
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  /**
   * Calculates last week's date range (Monday - Sunday).
   */
  private calculateLastWeekRange(currentDate: Date, currentDayOfWeek: number) {
    const daysToPreviousMonday = currentDayOfWeek + 6;
    const previousMondayDate = new Date(currentDate);
    previousMondayDate.setDate(currentDate.getDate() - daysToPreviousMonday);
    previousMondayDate.setHours(0, 0, 0, 0);

    const previousSundayDate = new Date(previousMondayDate);
    previousSundayDate.setDate(previousSundayDate.getDate() + 6);
    previousSundayDate.setHours(23, 59, 59, 999);

    const previousMondayString = previousMondayDate.toISOString().split('T')[0];

    return { previousMondayDate, previousSundayDate, previousMondayString };
  }

  /**
   * Audits active employee's timesheet status for the given week range.
   */
  private async auditEmployee(
    employee: User,
    previousMondayDate: Date,
    previousSundayDate: Date,
    previousMondayString: string,
    currentDayOfWeek: number,
  ): Promise<void> {
    const hasAllocation = await this.checkAllocationLastWeek(employee.id, previousMondayDate, previousSundayDate);
    if (!hasAllocation) {
      return;
    }

    const isSubmitted = await this.isTimesheetSubmitted(employee.id, previousMondayDate);
    if (isSubmitted) {
      return;
    }

    this.logger.log(`Employee "${employee.full_name || employee.username}" has NOT submitted timesheet for week ${previousMondayString}.`);

    const employeeDisplayName = employee.full_name || employee.username;

    if (currentDayOfWeek === AUDIT_DAYS.TUESDAY_REMINDER) {
      await this.emailService.sendTimesheetReminder(employee.email, employeeDisplayName, previousMondayString, REMINDER_NUMBERS.FIRST);
    } else if (currentDayOfWeek === AUDIT_DAYS.WEDNESDAY_REMINDER) {
      await this.emailService.sendTimesheetReminder(employee.email, employeeDisplayName, previousMondayString, REMINDER_NUMBERS.SECOND);
    } else if (currentDayOfWeek === AUDIT_DAYS.THURSDAY_FREEZE) {
      await this.handleFreezeAccess(employee, previousMondayString);
    }
  }

  /**
   * Checks if an employee has active allocations in the target week.
   */
  private async checkAllocationLastWeek(userId: number, previousMondayDate: Date, previousSundayDate: Date): Promise<boolean> {
    const allocations = await this.allocationRepository.find({
      where: { user_id: userId },
    });

    return allocations.some((allocation) => {
      const allocationStartDate = new Date(allocation.from_date);
      const allocationEndDate = new Date(allocation.to_date);
      return allocationStartDate <= previousSundayDate && allocationEndDate >= previousMondayDate;
    });
  }

  /**
   * Checks if the timesheet for the given week is submitted or approved.
   */
  private async isTimesheetSubmitted(userId: number, previousMondayDate: Date): Promise<boolean> {
    const timesheet = await this.timesheetRepository.findOne({
      where: {
        user_id: userId,
        week_start: previousMondayDate,
      },
    });

    return !!(
      timesheet &&
      (timesheet.status === TimesheetStatus.SUBMITTED || timesheet.status === TimesheetStatus.APPROVED)
    );
  }

  /**
   * Freezes timesheet access for the employee and notifies them and their reporting manager.
   */
  private async handleFreezeAccess(employee: User, previousMondayString: string): Promise<void> {
    if (employee.timesheet_frozen) {
      return;
    }

    const employeeDisplayName = employee.full_name || employee.username;
    this.logger.warn(`Freezing timesheet access for employee "${employeeDisplayName}"`);
    employee.timesheet_frozen = true;
    await this.userRepository.save(employee);

    const managerDisplayName = employee.reporting_manager?.full_name || employee.reporting_manager?.username || undefined;

    await this.emailService.sendTimesheetFreezeWarning(
      employee.email,
      employeeDisplayName,
      previousMondayString,
      managerDisplayName
    );

    if (employee.reporting_manager) {
      await this.emailService.sendTimesheetFreezeManagerNotice(
        employee.reporting_manager.email,
        employee.reporting_manager.full_name || employee.reporting_manager.username,
        employeeDisplayName,
        previousMondayString
      );
    }
  }
}
