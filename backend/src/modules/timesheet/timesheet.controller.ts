import {
  Get,
  Post,
  Body,
  Query,
  HttpStatus,
  ValidationPipe,
  ParseIntPipe,
  Param,
  Patch,
} from '@nestjs/common';
import { TimesheetService } from './timesheet.service';
import { SubmitTimesheetDto } from './dto/submit-timesheet.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PrmController } from '../../common/decorators/controller.decorator';
import { PrmEndpoint } from '../../common/decorators/endpoint.decorator';
import { API_ROUTES } from '../../common/constants/routes';

/**
 * Controller managing Employee weekly timesheet log submissions, manager approvals,
 * and allocations lookups.
 */
@PrmController(API_ROUTES.TAGS.TIMESHEETS, API_ROUTES.PREFIX)
export class TimesheetController {
  constructor(private readonly timesheetService: TimesheetService) {}

  /**
   * Endpoint for employees to query their project allocations active during a target week.
   */
  @Roles('EMPLOYEE')
  @PrmEndpoint({
    method: 'GET',
    path: 'timesheets/my-allocations',
    summary: 'Get My Allocations for target Week',
    description: 'Allows an authenticated Employee to fetch active project allocations during a week start date (must be a Monday).',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Allocations list retrieved successfully.' },
      { status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' },
    ],
  })
  async getMyAllocations(
    @CurrentUser() user: any,
    @Query('week_start_date') weekStartDate: string,
  ) {
    return this.timesheetService.getMyAllocations(user.id, weekStartDate);
  }

  /**
   * Endpoint to submit a weekly timesheet.
   */
  @Roles('EMPLOYEE')
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.TIMESHEETS.BASE,
    summary: 'Submit Weekly Timesheet',
    description: 'Allows an authenticated Employee to submit a weekly timesheet logging hours against their allocated projects.',
    statusCode: HttpStatus.CREATED,
    responses: [
      { status: HttpStatus.CREATED, description: 'Timesheet submitted successfully.' },
      { status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' },
      { status: HttpStatus.CONFLICT, description: 'Timesheet already submitted for this week.' },
    ],
  })
  async submitTimesheet(
    @CurrentUser() user: any,
    @Body(new ValidationPipe({ whitelist: true })) submitTimesheetDto: SubmitTimesheetDto,
  ) {
    return this.timesheetService.submitTimesheet(user.id, submitTimesheetDto);
  }

  /**
   * Endpoint for employees to list their historical logs.
   */
  @Roles('EMPLOYEE')
  @PrmEndpoint({
    method: 'GET',
    path: 'timesheets/my-timesheets',
    summary: 'List My Historical Timesheets',
    description: 'Retrieves all historical weekly timesheet logs submitted by the authenticated employee.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Timesheets list retrieved successfully.' },
    ],
  })
  async getMyTimesheets(@CurrentUser() user: any) {
    return this.timesheetService.getMyTimesheets(user.id);
  }

  /**
   * Endpoint for managers to list submitted team timesheets.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'GET',
    path: 'manager/timesheets',
    summary: 'List Team Timesheets',
    description: 'Allows a Manager or Admin to view all submitted timesheets with optional employee and date filters.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Timesheets retrieved successfully.' },
    ],
  })
  async getManagerTimesheets(
    @CurrentUser() user: any,
    @Query('week_start_date') weekStartDate?: string,
    @Query('employee_id') employeeId?: number,
  ) {
    return this.timesheetService.getManagerTimesheets(user, { week_start_date: weekStartDate, employee_id: employeeId });
  }

  /**
   * Endpoint to approve a timesheet.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'PATCH',
    path: 'manager/timesheets/:id/approve',
    summary: 'Approve a Timesheet',
    description: 'Allows a Manager or Admin to approve a submitted timesheet.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Timesheet approved successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'Timesheet not found.' },
    ],
  })
  async approveTimesheet(
    @CurrentUser() user: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.timesheetService.approveTimesheet(user, id);
  }
}
