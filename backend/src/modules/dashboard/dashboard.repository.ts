import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { User } from '@modules/user/entities/user.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';
import { UserDepartment } from '@modules/user/entities/user-department.entity';

@Injectable()
export class DashboardRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Allocation)
    private readonly allocationRepository: Repository<Allocation>,
  ) { }

  async countTotalUsers(): Promise<number> {
    return this.userRepository.count();
  }

  async countActiveUsers(): Promise<number> {
    return this.userRepository.count({ where: { active: true } });
  }

  async findAllUsersWithRolesAndAllocations(): Promise<User[]> {
    return this.userRepository.find({
      relations: {
        user_roles: { role: true },
        allocations: true,
      },
    });
  }

  async findActiveUsersWithRelations(): Promise<User[]> {
    return this.userRepository.find({
      where: { active: true },
      relations: {
        user_roles: { role: true },
        user_departments: { department: true },
        allocations: true,
      },
    });
  }

  async findActiveAllocations(from_date: Date): Promise<Allocation[]> {
    return this.allocationRepository.find({
      where: {
        to_date: MoreThanOrEqual(from_date),
      },
      relations: { user: true, project: true },
    });
  }

  async getRoleDistribution(now: Date): Promise<{ role: string; count: number }[]> {
    const raw = await this.userRepository.manager
      .createQueryBuilder(UserRole, 'ur')
      .innerJoin('ur.role', 'r')
      .select('r.code', 'role')
      .addSelect('COUNT(ur.user_id)', 'count')
      .where('ur.effective_from <= :now AND (ur.effective_to IS NULL OR ur.effective_to >= :now)', { now })
      .groupBy('r.code')
      .getRawMany();

    return raw.map((item) => ({
      role: item.role,
      count: Number(item.count),
    }));
  }

  async getDepartmentDistribution(): Promise<{ department: string; count: number }[]> {
    const raw = await this.userRepository.manager
      .createQueryBuilder(UserDepartment, 'ud')
      .innerJoin('ud.department', 'd')
      .select('d.name', 'department')
      .addSelect('COUNT(ud.user_id)', 'count')
      .groupBy('d.name')
      .getRawMany();

    return raw.map((item) => ({
      department: item.department || 'Unassigned',
      count: Number(item.count),
    }));
  }
}