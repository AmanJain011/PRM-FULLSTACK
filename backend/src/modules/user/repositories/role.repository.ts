import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '@modules/user/entities/role.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';

/**
 * Custom Repository managing user role definitions and assignments.
 */
@Injectable()
export class RoleRepository {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
  ) {}

  /**
   * Resolves a role definition by code.
   */
  async findRoleByCode(code: string): Promise<Role | null> {
    return this.roleRepository.findOne({ where: { code: code.toUpperCase() } });
  }

  /**
   * Creates a new corporate role definition.
   */
  async createRole(code: string): Promise<Role> {
    const role = new Role();
    role.code = code.toUpperCase();
    role.name = code.charAt(0).toUpperCase() + code.slice(1).toLowerCase();
    return this.roleRepository.save(role);
  }

  /**
   * Saves or updates a user-role mapping.
   */
  async saveUserRole(ur: UserRole): Promise<UserRole> {
    return this.userRoleRepository.save(ur);
  }

  /**
   * Resolves active user-role mapping details.
   */
  async findUserRole(user_id: number, role_id: number): Promise<UserRole | null> {
    return this.userRoleRepository.findOne({ where: { user_id: user_id, role_id: role_id } });
  }
}
