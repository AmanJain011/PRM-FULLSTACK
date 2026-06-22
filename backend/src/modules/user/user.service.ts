import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '@modules/user/entities/user.entity';
import { UserSecurity } from '@modules/user/entities/user-security.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';
import { UserSkill } from '@modules/user/entities/user-skill.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Project } from '@modules/project/entities/project.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AddSkillDto } from './dto/add-skill.dto';
import { SYSTEM_MESSAGES } from '../../common/constants/messages';
import { ROLES } from '../../common/constants/roles';
import { EMPLOYEE_STATUS } from '../../common/constants/statuses';
import { APP_CONFIG } from '../../common/constants/config';
import { EmailService } from '../../core/email/email.service';
import { UserRepository } from './repositories/user.repository';
import { SecurityRepository } from './repositories/security.repository';
import { RoleRepository } from './repositories/role.repository';
import { SkillRepository } from './repositories/skill.repository';
import { DepartmentRepository } from './repositories/department.repository';

/**
 * Service managing user account lifecycle, dynamic credentials, profiles, skills,
 * and corporate departments.
 */
@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityRepository: SecurityRepository,
    private readonly roleRepository: RoleRepository,
    private readonly skillRepository: SkillRepository,
    private readonly deptRepository: DepartmentRepository,
    @InjectRepository(Allocation)
    private readonly allocationRepository: Repository<Allocation>,
    private readonly emailService: EmailService,
  ) { }

  /**
   * Validates that the username is unique in the system.
   * 
   * @param username - Username to validate
   * @throws ConflictException if username exists
   */
  private async validateUsernameUniqueness(username: string): Promise<void> {
    const existingUsername = await this.userRepository.findOneByUsername(username);
    if (existingUsername) {
      throw new ConflictException(SYSTEM_MESSAGES.ERROR.USERNAME_EXISTS);
    }
  }

  /**
   * Resolves or auto-generates a unique employee code.
   * 
   * @param providedCode - Optional employee code provided by the client
   * @returns Resolved unique employee code string
   * @throws ConflictException if provided code already exists
   */
  private async generateEmployeeCode(providedCode?: string): Promise<string> {
    if (providedCode) {
      const code = providedCode.toUpperCase();
      const existing = await this.userRepository.findOneByEmployeeCode(code);
      if (existing) {
        throw new ConflictException(SYSTEM_MESSAGES.ERROR.EMPLOYEE_CODE_EXISTS);
      }
      return code;
    }

    let empCode = `EMP${Math.floor(100000 + Math.random() * 900000)}`;
    const existing = await this.userRepository.findOneByEmployeeCode(empCode);
    if (existing) {
      empCode = `EMP${Math.floor(100000 + Math.random() * 900000)}`;
    }
    return empCode;
  }

  /**
   * Generates a temporary default password based on the username.
   * 
   * @param username - Username of the user
   * @returns Temporary password string
   */
  private generateTempPassword(username: string): string {
    const firstLetter = username.charAt(0).toUpperCase();
    const rest = username.slice(1);
    return `${firstLetter}${rest}@1234`;
  }

  /**
   * Persists the user security credentials mapping.
   * 
   * @param user_id - ID of the User
   * @param password_hash - Hashed password string
   */
  private async saveUserSecurity(user_id: number, password_hash: string): Promise<void> {
    const security = new UserSecurity();
    security.user_id = user_id;
    security.password_hash = password_hash;
    security.must_change_password = true;
    await this.securityRepository.saveSecurity(security);
  }

  /**
   * Records a user's initial or updated password to historical tracking.
   * 
   * @param userId - ID of the User
   * @param passwordHash - Hashed password string
   */
  private async savePasswordHistory(userId: number, passwordHash: string): Promise<void> {
    await this.securityRepository.savePasswordHistory(userId, passwordHash);
  }

  /**
   * Associates a user with a specific role code.
   * 
   * @param userId - ID of the User
   * @param roleCode - Code representing the role
   */
  private async mapAndSaveUserRole(userId: number, roleCode: string): Promise<void> {
    let dbRole = await this.roleRepository.findRoleByCode(roleCode);
    if (!dbRole) {
      dbRole = await this.roleRepository.createRole(roleCode);
    }

    const userRole = new UserRole();
    userRole.user_id = userId;
    userRole.role_id = dbRole.id;
    userRole.effective_from = new Date();
    await this.roleRepository.saveUserRole(userRole);
  }

  /**
   * Extracts active role codes for a user based on temporal validity.
   * 
   * @param user_roles - List of user-role relationships
   * @param now - Current timestamp reference
   * @returns List of active role code strings
   */
  private getActiveRoles(user_roles: UserRole[], now: Date): string[] {
    return (user_roles || [])
      .filter((ur) => ur.effective_from <= now && (!ur.effective_to || ur.effective_to >= now))
      .map((ur) => ur.role.code);
  }

  /**
   * Evaluates if a user has active project allocations or manages active projects.
   * 
   * @param allocations - List of user project allocations
   * @param managed_projects - List of projects managed by the user
   * @param now - Current timestamp reference
   * @returns Boolean indicating if the user is currently allocated
   */
  private isUserAllocated(allocations: Allocation[], managed_projects: Project[], now: Date): boolean {
    const hasActiveAllocations = (allocations || []).some((a) => new Date(a.to_date) >= now);
    const hasActiveManagedProjects = (managed_projects || []).some((p) => p.status !== 'COMPLETED');
    return hasActiveAllocations || hasActiveManagedProjects;
  }

  /**
   * Maps user skills to backward-compatible legacy representations.
   * 
   * @param user_skills - List of user-skill relations
   * @returns Formatted legacy skill representation list
   */
  private mapSkills(user_skills: UserSkill[]): any[] {
    return (user_skills || []).map((us) => ({
      id: us.skill_id,
      'skill_name': us.skill.name,
      category: us.skill.category.name,
      'proficiency_level': us.proficiency_level,
    }));
  }

  /**
   * Maps user project allocations including calculated utilization details.
   * 
   * @param allocations - List of user allocations
   * @returns Formatted allocation list
   */
  private mapAllocations(allocations: Allocation[]): any[] {
    return (allocations || []).map((a) => ({
      id: a.id,
      'user_id': a.user_id,
      'project_id': a.project_id,
      'utilization_pct': Number(a.utilization_pct),
      'utilisation_percentage': Number(a.utilization_pct),
      'from_date': a.from_date,
      'to_date': a.to_date,
      project: a.project,
    }));
  }

  /**
   * Standardizes user database entity format to unified response format.
   * 
   * @param user - User database record
   * @param activeRoles - Active role codes
   * @param isAllocated - Allocation status
   * @param deptName - Associated department name
   * @param legacySkills - Formatted skill mappings
   * @param mappedAllocations - Formatted allocation mappings
   * @returns Standardized unified profile object
   */
  private formatUserObject(
    user: User,
    activeRoles: string[],
    isAllocated: boolean,
    deptName: string,
    legacySkills?: any[],
    mappedAllocations?: any[],
  ): any {
    const formatted: any = {
      id: user.id,
      username: user.username,
      email: user.email,
      'employee_code': user.employee_code,
      'full_name': user.full_name,
      designation: user.designation,
      active: user.active,
      'is_active': user.active,
      role: activeRoles[0] || ROLES.EMPLOYEE,
      roles: activeRoles,
      'force_password_change': user.security?.must_change_password || false,
      employee: {
        id: user.id,
        'full_name': user.full_name || '',
        email: user.email,
        department: deptName,
        designation: user.designation || '',
        status: isAllocated ? EMPLOYEE_STATUS.ALLOCATED : EMPLOYEE_STATUS.BENCH,
      },
    };

    if (legacySkills !== undefined) {
      formatted.skills = legacySkills;
      formatted.employee.skills = legacySkills;
    }

    if (mappedAllocations !== undefined) {
      formatted.allocations = mappedAllocations;
      formatted.employee.allocations = mappedAllocations;
    }

    if (user.timesheet_frozen !== undefined) {
      formatted.timesheet_frozen = user.timesheet_frozen;
    }

    return formatted;
  }

  /**
   * Updates basic metadata fields on user.
   * 
   * @param user - User record to update
   * @param updateUserDto - Updated data payload
   */
  private async updateUserProfile(user: User, updateUserDto: UpdateUserDto): Promise<void> {
    if (updateUserDto.full_name !== undefined) user.full_name = updateUserDto.full_name;
    if (updateUserDto.designation !== undefined) user.designation = updateUserDto.designation;
    if (updateUserDto.email !== undefined) user.email = updateUserDto.email;
    await this.userRepository.save(user);
  }

  /**
   * Re-evaluates and maps updated corporate role for a user.
   * 
   * @param userId - ID of the User
   * @param currentRoles - Current list of roles assigned to the user
   * @param newRoleCode - Code for the new role assignment
   */
  private async updateUserRole(userId: number, currentRoles: UserRole[], newRoleCode?: string): Promise<void> {
    if (!newRoleCode) return;

    const now = new Date();
    const upperRole = newRoleCode.toUpperCase();
    const isRoleAlreadyActive = currentRoles.some((ur) => ur.role.code === upperRole);

    if (isRoleAlreadyActive) return;

    for (const ur of currentRoles) {
      ur.effective_to = now;
      await this.roleRepository.saveUserRole(ur);
    }

    let role = await this.roleRepository.findRoleByCode(upperRole);
    if (!role) {
      role = await this.roleRepository.createRole(upperRole);
    }

    const userRole = await this.roleRepository.findUserRole(userId, role.id);

    if (userRole) {
      userRole.effective_from = now;
      userRole.effective_to = null;
      await this.roleRepository.saveUserRole(userRole);
    } else {
      const newUserRole = new UserRole();
      newUserRole.user_id = userId;
      newUserRole.role_id = role.id;
      newUserRole.effective_from = now;
      newUserRole.effective_to = null;
      await this.roleRepository.saveUserRole(newUserRole);
    }
  }

  /**
   * Re-allocates department ownership details for user.
   * 
   * @param userId - ID of the User
   * @param deptName - New department name
   */
  private async updateUserDepartment(userId: number, deptName?: string): Promise<void> {
    if (deptName === undefined) return;

    await this.deptRepository.deleteUserDepartments(userId);

    const trimmedDeptName = deptName.trim();
    if (!trimmedDeptName) return;

    const dept = await this.deptRepository.getOrCreateDepartment(trimmedDeptName);
    await this.deptRepository.saveUserDepartment(userId, dept.id);
  }

  /**
   * Creates a user account with defaults and dynamic roles.
   * 
   * @param createUserDto - Payload details
   * @returns Created user metadata (password excluded)
   */
  async create(createUserDto: CreateUserDto): Promise<Partial<User>> {
    const { username, role, email, employee_code, full_name, designation } = createUserDto;

    await this.validateUsernameUniqueness(username);
    const empCode = await this.generateEmployeeCode(employee_code);

    const tempPassword = this.generateTempPassword(username);
    const hashedPassword = await bcrypt.hash(tempPassword, APP_CONFIG.BCRYPT_SALT_ROUNDS);

    const user = new User();
    user.username = username.toLowerCase();
    user.email = email.toLowerCase();
    user.employee_code = empCode;
    user.full_name = full_name || '';
    user.designation = designation || '';
    user.active = true;

    const savedUser = await this.userRepository.save(user);

    await this.saveUserSecurity(savedUser.id, hashedPassword);
    await this.savePasswordHistory(savedUser.id, hashedPassword);
    await this.mapAndSaveUserRole(savedUser.id, role);

    return this.findOne(savedUser.id);
  }

  /**
   * Retrieves all users mapped to backwards compatible frontend formats.
   * 
   * @returns Formatted user profile list
   */
  async findAll(): Promise<any[]> {
    const users = await this.userRepository.findAll();
    const now = new Date();

    return users.map((user) => {
      const activeRoles = this.getActiveRoles(user.user_roles, now);
      const deptName = user.user_departments[0]?.department?.name || '';
      const isAllocated = this.isUserAllocated(user.allocations, user.managed_projects, now);

      return this.formatUserObject(user, activeRoles, isAllocated, deptName);
    });
  }

  /**
   * Fetches detailed data for a specific user ID.
   * 
   * @param id - User ID
   * @returns Unified user profile details
   * @throws NotFoundException if user doesn't exist
   */
  async findOne(id: number): Promise<any> {
    const user = await this.userRepository.findOneById(id);

    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(id)));
    }

    const now = new Date();
    const activeRoles = this.getActiveRoles(user.user_roles, now);
    const deptName = user.user_departments[0]?.department?.name || '';
    const isAllocated = this.isUserAllocated(user.allocations, user.managed_projects, now);

    const legacySkills = this.mapSkills(user.user_skills);
    const mappedAllocations = this.mapAllocations(user.allocations);

    return this.formatUserObject(
      user,
      activeRoles,
      isAllocated,
      deptName,
      legacySkills,
      mappedAllocations,
    );
  }

  /**
   * Resets a user password to default.
   * 
   * @param id - User ID
   * @returns Temporary password details
   * @throws NotFoundException if user or security mapping doesn't exist
   */
  async resetPassword(id: number): Promise<{ message: string; tempPassword: string }> {
    const user = await this.userRepository.findOneWithSecurity(id);
    if (!user || !user.security) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(id)));
    }

    const tempPassword = this.generateTempPassword(user.username);
    const hashedPassword = await bcrypt.hash(tempPassword, APP_CONFIG.BCRYPT_SALT_ROUNDS);

    const security = user.security;
    security.password_hash = hashedPassword;
    security.must_change_password = true;
    await this.securityRepository.saveSecurity(security);

    await this.securityRepository.savePasswordHistory(user.id, hashedPassword);

    return {
      message: SYSTEM_MESSAGES.SUCCESS.PASSWORD_RESET,
      tempPassword,
    };
  }

  /**
   * Deactivates a user profile and terminates all their active allocations.
   * 
   * @param id - User ID
   * @returns Success message payload
   * @throws NotFoundException if user doesn't exist
   */
  async deactivate(id: number): Promise<{ message: string }> {
    const user = await this.userRepository.findOneById(id);
    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(id)));
    }

    user.active = false;
    await this.userRepository.save(user);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeAllocations = await this.allocationRepository.find({
      where: { 'user_id': id },
    });

    for (const allocation of activeAllocations) {
      const to_date = new Date(allocation.to_date);
      if (to_date >= today) {
        allocation.to_date = new Date();
        await this.allocationRepository.save(allocation);
      }
    }

    return { message: SYSTEM_MESSAGES.SUCCESS.USER_DEACTIVATED };
  }

  /**
   * Reactivates a deactivated user.
   * 
   * @param id - User ID
   * @returns Success message payload
   * @throws NotFoundException if user doesn't exist
   */
  async reactivate(id: number): Promise<{ message: string }> {
    const user = await this.userRepository.findOneById(id);
    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(id)));
    }

    user.active = true;
    await this.userRepository.save(user);

    return { message: SYSTEM_MESSAGES.SUCCESS.USER_REACTIVATED };
  }

  /**
   * Updates user metadata, roles, and departments.
   * 
   * @param id - User ID
   * @param updateUserDto - Update parameters payload
   * @returns Success message payload
   * @throws NotFoundException if user doesn't exist
   */
  async update(id: number, updateUserDto: UpdateUserDto): Promise<{ message: string }> {
    const user = await this.userRepository.findOneById(id);

    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(id)));
    }

    await this.updateUserProfile(user, updateUserDto);
    await this.updateUserRole(id, user.user_roles, updateUserDto.role);
    await this.updateUserDepartment(id, updateUserDto.department);

    return { message: SYSTEM_MESSAGES.SUCCESS.USER_UPDATED };
  }

  /**
   * Registers designation and department details directly on user profiles.
   * 
   * @param payload - Employee details payload
   * @returns Updated user profile details
   * @throws NotFoundException if user doesn't exist
   */
  async createEmployeeProfile(payload: any): Promise<any> {
    const user = await this.userRepository.findOneById(payload.user_id);

    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(payload.user_id)));
    }

    user.full_name = payload.full_name;
    user.email = payload.email || user.email;
    user.designation = payload.designation;
    await this.userRepository.save(user);

    await this.updateUserDepartment(user.id, payload.department);

    return this.findOne(user.id);
  }

  /**
   * Lists all registered employee profiles applying filters.
   * 
   * @param filters - Status and department search parameters
   * @returns List of matching formatted employee details
   */
  async findAllEmployees(filters: { status?: string; department?: string }): Promise<any[]> {
    const allUsers = await this.findAll();
    let employees = allUsers.filter((u) => u.role === ROLES.EMPLOYEE);

    if (filters.status) {
      employees = employees.filter((e) => e.employee?.status === filters.status);
    }

    if (filters.department) {
      const targetDept = filters.department.toLowerCase();
      employees = employees.filter((e) => e.employee?.department?.toLowerCase() === targetDept);
    }

    return employees.map((e) => ({
      id: e.id,
      'user_id': e.id,
      'full_name': e.full_name,
      email: e.email,
      department: e.employee.department,
      designation: e.designation,
      status: e.employee.status,
      'is_active': e.active,
      skills: e.skills || [],
      user: {
        id: e.id,
        username: e.username,
        active: e.active,
        'is_active': e.active,
      },
    }));
  }

  /**
   * Adds or updates user skill mappings.
   * 
   * @param userId - ID of the User
   * @param addSkillDto - Skill payload boundaries
   * @returns Success verification payload
   * @throws NotFoundException if user doesn't exist
   */
  async addSkill(user_id: number, addSkillDto: AddSkillDto): Promise<any> {
    const user = await this.userRepository.findOneById(user_id);
    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(user_id)));
    }

    const category = await this.skillRepository.getOrCreateCategory(addSkillDto.category);
    const skill = await this.skillRepository.getOrCreateSkill(addSkillDto.skill_name, category.id);
    await this.skillRepository.saveUserSkill(user_id, skill.id, addSkillDto.proficiency_level);

    return { success: true };
  }

  /**
   * Deletes allocation user skill record if it exists.
   * 
   * @param user_id - ID of the User
   * @param skill_id - ID of the Skill
   * @returns Success verification payload
   * @throws NotFoundException if mapping doesn't exist
   */
  async removeSkill(userId: number, skillId: number): Promise<any> {
    const userSkill = await this.skillRepository.removeUserSkill(userId, skillId);
    if (!userSkill) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.SKILL_NOT_FOUND);
    }
    return { message: 'Skill removed successfully' };
  }

  /**
   * Finds direct subordinates of a manager who are currently frozen.
   * 
   * @param manager - Active manager user payload
   * @returns List of frozen subordinate records
   */
  async findFrozenSubordinates(manager: any): Promise<any[]> {
    const reportingManagerId = manager.role !== ROLES.ADMIN ? manager.id : undefined;
    const frozen = await this.userRepository.findFrozenSubordinates(reportingManagerId);

    return frozen.map((user) => ({
      id: user.id,
      'full_name': user.full_name || user.username,
      username: user.username,
      email: user.email,
      'employee_code': user.employee_code,
      designation: user.designation,
      department: user.user_departments[0]?.department?.name || 'N/A',
    }));
  }

  /**
   * Restores timesheet access for a frozen employee.
   * 
   * @param manager - Manager user payload
   * @param employeeId - ID of the employee to restore
   * @returns Success verification payload
   * @throws NotFoundException if user doesn't exist
   * @throws BadRequestException if timesheet access isn't frozen
   * @throws ForbiddenException if unauthorized to manage the employee
   */
  async restoreTimesheetAccess(manager: any, employeeId: number): Promise<any> {
    const user = await this.userRepository.findOneWithManager(employeeId);

    if (!user) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.USER_NOT_FOUND.replace('{id}', String(employeeId)));
    }

    if (!user.timesheet_frozen) {
      throw new BadRequestException('Employee timesheet access is not frozen.');
    }

    if (manager.role !== ROLES.ADMIN && Number(user.reporting_manager_id) !== Number(manager.id)) {
      throw new ForbiddenException('You are not authorized to restore timesheet access for this employee.');
    }

    user.timesheet_frozen = false;
    await this.userRepository.save(user);

    await this.emailService.sendTimesheetRestored(
      user.email,
      user.full_name || user.username,
      manager.full_name || manager.username,
    );

    return { success: true, message: 'Timesheet access restored successfully.' };
  }
}
