import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project, ProjectStatus } from '@modules/project/entities/project.entity';

/**
 * Custom Repository managing database operations for the Project entity.
 */
@Injectable()
export class ProjectRepository {
  constructor(
    @InjectRepository(Project)
    private readonly repo: Repository<Project>,
  ) {}

  /**
   * Resolves a project by ID.
   */
  async findOneById(id: number): Promise<Project | null> {
    return this.repo.findOne({ where: { id } });
  }

  /**
   * Resolves a project by ID with all relations loaded.
   */
  async findOneWithRelations(id: number): Promise<Project | null> {
    return this.repo.findOne({
      where: { id },
      relations: {
        manager: true,
        milestones: true,
        allocations: {
          user: true,
        },
      },
    });
  }

  /**
   * Lists all projects with relations loaded.
   */
  async findAll(): Promise<Project[]> {
    return this.repo.find({
      relations: {
        manager: true,
        milestones: true,
        allocations: {
          user: true,
        },
      },
      order: { id: 'ASC' },
    });
  }

  /**
   * Lists projects filtered by manager.
   */
  async findManagerProjects(manager_user_id?: number): Promise<Project[]> {
    const findOptions: any = {
      relations: {
        manager: true,
        milestones: true,
        allocations: {
          user: true,
        },
      },
      order: { id: 'ASC' },
      where: {},
    };
    if (manager_user_id !== undefined) {
      findOptions.where.manager_user_id = manager_user_id;
    }
    return this.repo.find(findOptions);
  }

  /**
   * Counts currently active projects.
   */
  async countActiveProjects(): Promise<number> {
    return this.repo.count({ where: { status: ProjectStatus.ACTIVE } });
  }

  /**
   * Saves or updates a project entity.
   */
  async save(project: Project): Promise<Project> {
    return this.repo.save(project);
  }
}
