import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Milestone } from '@modules/project/entities/milestone.entity';

/**
 * Custom Repository managing database operations for the Milestone entity.
 */
@Injectable()
export class MilestoneRepository {
  constructor(
    @InjectRepository(Milestone)
    private readonly repo: Repository<Milestone>,
  ) {}

  /**
   * Saves or updates a milestone entity.
   */
  async save(milestone: Milestone): Promise<Milestone> {
    return this.repo.save(milestone);
  }

  /**
   * Resolves a milestone by its ID and project ID context.
   */
  async findOneByIdAndProjectId(id: number, project_id: number): Promise<Milestone | null> {
    return this.repo.findOne({ where: { id, project_id: project_id } });
  }
}
