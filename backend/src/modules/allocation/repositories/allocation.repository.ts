import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Allocation } from '@modules/allocation/entities/allocation.entity';

/**
 * Custom Repository managing database operations for the Allocation entity.
 */
@Injectable()
export class AllocationRepository {
  constructor(
    @InjectRepository(Allocation)
    private readonly repo: Repository<Allocation>,
  ) {}

  /**
   * Resolves an allocation record by ID.
   */
  async findOneById(id: number): Promise<Allocation | null> {
    return this.repo.findOne({ where: { id } });
  }

  /**
   * Resolves allocations associated with a specific user.
   */
  async findOverlappingAllocations(user_id: number): Promise<Allocation[]> {
    return this.repo.find({ where: { user_id: user_id } });
  }

  /**
   * Lists active allocations with related user and project details loaded.
   */
  async findActiveAllocations(): Promise<Allocation[]> {
    return this.repo.find({
      relations: {
        user: true,
        project: true,
      },
      order: { id: 'ASC' },
    });
  }

  /**
   * Deletes allocations matching user and project criteria.
   */
  async deleteByUserIdAndProjectId(user_id: number, project_id: number): Promise<void> {
    await this.repo.delete({ user_id: user_id, project_id: project_id });
  }

  /**
   * Deletes allocation records matching specific criteria.
   */
  async delete(criteria: any): Promise<void> {
    await this.repo.delete(criteria);
  }

  /**
   * Saves or updates an allocation entity.
   */
  async save(allocation: Allocation): Promise<Allocation> {
    return this.repo.save(allocation);
  }

  /**
   * Finds allocation records using TypeORM options.
   */
  async find(options?: any): Promise<Allocation[]> {
    return this.repo.find(options);
  }
}
