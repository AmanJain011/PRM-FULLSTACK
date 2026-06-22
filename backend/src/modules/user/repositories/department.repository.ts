import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '@modules/user/entities/department.entity';
import { UserDepartment } from '@modules/user/entities/user-department.entity';

/**
 * Custom Repository managing user corporate department allocations and definitions.
 */
@Injectable()
export class DepartmentRepository {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    @InjectRepository(UserDepartment)
    private readonly userDeptRepository: Repository<UserDepartment>,
  ) {}

  /**
   * Clears all department mappings for a specific user.
   */
  async deleteUserDepartments(user_id: number): Promise<void> {
    await this.userDeptRepository.delete({ user_id: user_id });
  }

  /**
   * Resolves or creates a corporate department by name.
   */
  async getOrCreateDepartment(name: string): Promise<Department> {
    const trimmed = name.trim();
    let dept = await this.departmentRepository.findOne({ where: { name: trimmed } });
    if (!dept) {
      dept = new Department();
      dept.name = trimmed;
      dept = await this.departmentRepository.save(dept);
    }
    return dept;
  }

  /**
   * Associates a user with a department.
   */
  async saveUserDepartment(user_id: number, department_id: number): Promise<UserDepartment> {
    const userDept = new UserDepartment();
    userDept.user_id = user_id;
    userDept.department_id = department_id;
    return this.userDeptRepository.save(userDept);
  }
}
