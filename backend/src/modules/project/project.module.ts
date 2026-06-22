import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectService } from './project.service';
import { ProjectController } from './project.controller';
import { Project } from '@modules/project/entities/project.entity';
import { User } from '@modules/user/entities/user.entity';
import { Milestone } from '@modules/project/entities/milestone.entity';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { ProjectMember } from '@modules/project/entities/project-member.entity';
import { ProjectMemberRole } from '@modules/project/entities/project-member-role.entity';
import { SystemConfigModule } from '../system-config/system-config.module';
import { AiModule } from '../ai/ai.module';
import { ProjectRepository } from './repositories/project.repository';
import { MilestoneRepository } from './repositories/milestone.repository';

/**
 * NestJS Module managing Projects, Project Members, and Milestones.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Project,
      User,
      Milestone,
      Timesheet,
      Allocation,
      ProjectMember,
      ProjectMemberRole,
    ]),
    forwardRef(() => SystemConfigModule),
    forwardRef(() => AiModule),
  ],
  controllers: [ProjectController],
  providers: [
    ProjectService,
    ProjectRepository,
    MilestoneRepository,
  ],
  exports: [
    ProjectService,
    ProjectRepository,
    MilestoneRepository,
  ],
})
export class ProjectModule { }
