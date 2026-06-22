import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@modules/user/entities/user.entity';

/**
 * Custom Repository managing database access operations for the User entity.
 */
@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  /**
   * Resolves a user by ID with all relations loaded.
   */
  async findOneById(id: number): Promise<User | null> {
    return this.repo.findOne({
      where: { id },
      relations: {
        security: true,
        user_roles: { role: true },
        user_departments: { department: true },
        user_skills: {
          skill: {
            category: true,
          },
        },
        allocations: {
          project: true,
        },
        managed_projects: true,
      },
    });
  }

  /**
   * Resolves a user by username.
   */
  async findOneByUsername(username: string): Promise<User | null> {
    return this.repo.findOne({ where: { username: username.toLowerCase() } });
  }

  /**
   * Resolves a user by employee code.
   */
  async findOneByEmployeeCode(code: string): Promise<User | null> {
    return this.repo.findOne({ where: { employee_code: code } });
  }

  /**
   * Resolves a user with their security credentials loaded.
   */
  async findOneWithSecurity(id: number): Promise<User | null> {
    return this.repo.findOne({ where: { id }, relations: { security: true } });
  }

  /**
   * Resolves a user with their reporting manager loaded.
   */
  async findOneWithManager(id: number): Promise<User | null> {
    return this.repo.findOne({ where: { id }, relations: { reporting_manager: true } });
  }

  /**
   * Saves or updates a user entity.
   */
  async save(user: User): Promise<User> {
    return this.repo.save(user);
  }

  /**
   * Lists all users with basic relations.
   */
  async findAll(): Promise<User[]> {
    return this.repo.find({
      relations: {
        security: true,
        user_roles: { role: true },
        user_departments: { department: true },
        allocations: true,
        managed_projects: true,
      },
      order: {
        active: 'DESC',
        updated_at: 'DESC',
      },
    });
  }

  /**
   * Resolves active frozen subordinates.
   */
  async findFrozenSubordinates(reporting_manager_id?: number): Promise<User[]> {
    const whereCondition: any = {
      timesheet_frozen: true,
      active: true,
    };
    if (reporting_manager_id !== undefined) {
      whereCondition.reporting_manager_id = reporting_manager_id;
    }
    return this.repo.find({
      where: whereCondition,
      relations: {
        reporting_manager: true,
        user_departments: { department: true },
      },
    });
  }
}
