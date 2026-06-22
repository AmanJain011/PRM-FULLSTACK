import {
  Param,
  Body,
  Query,
  HttpStatus,
  ValidationPipe,
  ParseIntPipe,
  Get,
  Patch,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AddSkillDto } from './dto/add-skill.dto';
import { PrmController } from '../../common/decorators/controller.decorator';
import { PrmEndpoint } from '../../common/decorators/endpoint.decorator';
import { API_ROUTES } from '../../common/constants/routes';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

/**
 * Controller handling User account lifecycle, corporate profiles, and skill inventory.
 */
@PrmController(API_ROUTES.TAGS.USERS, API_ROUTES.PREFIX)
export class UserController {
  constructor(private readonly userService: UserService) { }

  /**
   * Creates a new User login account.
   */
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.USERS.BASE,
    summary: 'Create User Account',
    description: 'Allows an Admin to create a new User account. Sets a default temporary password and forces password change on first login.',
    statusCode: HttpStatus.CREATED,
    responses: [
      { status: HttpStatus.CREATED, description: 'User created successfully.' },
      { status: HttpStatus.CONFLICT, description: 'Username already exists.' },
    ],
  })
  async create(@Body(new ValidationPipe({ whitelist: true })) createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  /**
   * Lists all User accounts in the system.
   */
  @PrmEndpoint({
    method: 'GET',
    path: API_ROUTES.USERS.BASE,
    summary: 'List All Users',
    description: 'Retrieves a list of all user accounts in the system (passwords excluded).',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Users retrieved successfully.' },
    ],
  })
  async findAll() {
    return this.userService.findAll();
  }

  /**
   * Resets password to standard temporary credentials.
   */
  @PrmEndpoint({
    method: 'PUT',
    path: 'users/' + API_ROUTES.USERS.RESET_PASSWORD,
    summary: 'Reset User Password',
    description: 'Resets a user\'s password to a temporary password, and forces them to change it on their next login.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Password reset successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'User not found.' },
    ],
  })
  async resetPassword(@Param('id', ParseIntPipe) id: number) {
    return this.userService.resetPassword(id);
  }

  /**
   * Deactivates user and terminates allocations.
   */
  @PrmEndpoint({
    method: 'PUT',
    path: 'users/' + API_ROUTES.USERS.DEACTIVATE,
    summary: 'Deactivate User Account',
    description: 'Deactivates a user account, preventing login. Also ends active allocations.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'User deactivated successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'User not found.' },
    ],
  })
  async deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.userService.deactivate(id);
  }

  /**
   * Reactivates a deactivated user.
   */
  @PrmEndpoint({
    method: 'PUT',
    path: 'users/' + API_ROUTES.USERS.REACTIVATE,
    summary: 'Reactivate User Account',
    description: 'Reactivates a deactivated user account, allowing login.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'User reactivated successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'User not found.' },
    ],
  })
  async reactivate(@Param('id', ParseIntPipe) id: number) {
    return this.userService.reactivate(id);
  }

  /**
   * Updates user profile attributes.
   */
  @PrmEndpoint({
    method: 'PUT',
    path: 'users/:id',
    summary: 'Update User Profile',
    description: 'Updates user details (full name, department, designation, and roles).',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'User updated successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'User not found.' },
    ],
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ValidationPipe({ whitelist: true })) updateUserDto: UpdateUserDto,
  ) {
    return this.userService.update(id, updateUserDto);
  }

  /**
   * Register Profile details (Backward compatibility for POST /employees).
   */
  @PrmEndpoint({
    method: 'POST',
    path: 'employees',
    summary: 'Setup Employee profile details',
    description: 'Registers profile name, designation, and department details on User.',
    statusCode: HttpStatus.CREATED,
    responses: [
      { status: HttpStatus.CREATED, description: 'Profile setup successful.' },
    ],
  })
  async createEmployeeProfile(@Body(new ValidationPipe({ whitelist: true })) payload: any) {
    return this.userService.createEmployeeProfile(payload);
  }

  /**
   * List Profiles with status/department filters (Backward compatibility for GET /employees).
   */
  @PrmEndpoint({
    method: 'GET',
    path: 'employees',
    summary: 'Query Employee profiles list',
    description: 'Retrieves all profiles having employee roles.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Profiles loaded successfully.' },
    ],
  })
  async findAllEmployees(
    @Query('status') status?: string,
    @Query('department') department?: string,
  ) {
    return this.userService.findAllEmployees({ status, department });
  }

  /**
   * Get Employee profile by ID (Backward compatibility for GET /employees/:id).
   */
  @PrmEndpoint({
    method: 'GET',
    path: 'employees/:id',
    summary: 'Get Detailed Employee Profile',
    description: 'Retrieves full details of a specific profile.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Profile details found.' },
      { status: HttpStatus.NOT_FOUND, description: 'Profile not found.' },
    ],
  })
  async findOneEmployee(@Param('id', ParseIntPipe) id: number) {
    return this.userService.findOne(id);
  }

  /**
   * Edit Employee profile by ID (Backward compatibility for PUT /employees/:id).
   */
  @PrmEndpoint({
    method: 'PUT',
    path: 'employees/:id',
    summary: 'Update Employee Profile details',
    description: 'Modifies profile designation and department details.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Profile updated successfully.' },
    ],
  })
  async updateEmployee(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ValidationPipe({ whitelist: true })) updateEmployeeDto: UpdateUserDto,
  ) {
    return this.userService.update(id, updateEmployeeDto);
  }

  /**
   * Deactivate Employee profile (Backward compatibility for PUT /employees/:id/deactivate).
   */
  @PrmEndpoint({
    method: 'PUT',
    path: 'employees/:id/deactivate',
    summary: 'Deactivate profile',
    description: 'Deactivates profile and terminates allocations.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Employee deactivated successfully.' },
    ],
  })
  async deactivateEmployee(@Param('id', ParseIntPipe) id: number) {
    return this.userService.deactivate(id);
  }

  /**
   * Add Skill (Backward compatibility for POST /employees/:id/skills).
   */
  @PrmEndpoint({
    method: 'POST',
    path: 'employees/:id/skills',
    summary: 'Register Employee Skill',
    description: 'Registers or updates skill proficiency.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Skill registered/updated successfully.' },
    ],
  })
  async addSkill(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ValidationPipe({ whitelist: true })) addSkillDto: AddSkillDto,
  ) {
    return this.userService.addSkill(id, addSkillDto);
  }

  /**
   * Remove Skill (Backward compatibility for DELETE /employees/:id/skills/:skill_id).
   */
  @PrmEndpoint({
    method: 'DELETE',
    path: 'employees/:id/skills/:skillId',
    summary: 'Remove Employee Skill',
    description: 'Deletes skill entry from employee\'s profile.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Skill deleted successfully.' },
    ],
  })
  async removeSkill(
    @Param('id', ParseIntPipe) id: number,
    @Param('skillId', ParseIntPipe) skill_id: number,
  ) {
    return this.userService.removeSkill(id, skill_id);
  }

  /**
   * List frozen subordinates (only for Manager or Admin).
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'GET',
    path: 'manager/employees/frozen',
    summary: 'Get Frozen Subordinates list',
    description: 'Allows a Manager or Admin to retrieve subordinates whose timesheets are currently frozen.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Frozen employees retrieved successfully.' },
    ],
  })
  async getFrozenSubordinates(@CurrentUser() user: any) {
    return this.userService.findFrozenSubordinates(user);
  }

  /**
   * Restore timesheet access for direct subordinate.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'PATCH',
    path: 'manager/employees/:id/restore-timesheet',
    summary: 'Restore Subordinate Timesheet Access',
    description: 'Allows a Manager or Admin to restore timesheet logging access for a subordinate.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Timesheet access restored successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'Employee not found.' },
      { status: HttpStatus.FORBIDDEN, description: 'Not authorized (not direct manager).' },
    ],
  })
  async restoreTimesheet(
    @CurrentUser() user: any,
    @Param('id', ParseIntPipe) employeeId: number,
  ) {
    return this.userService.restoreTimesheetAccess(user, employeeId);
  }
}  