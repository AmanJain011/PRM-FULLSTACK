import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SchedulerService } from './scheduler.service';
import { TimesheetAuditService } from './timesheet-audit.service';
import { ProjectRiskAuditService } from './project-risk-audit.service';
import { User } from '@modules/user/entities/user.entity';
import { Project } from '@modules/project/entities/project.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { SystemConfigModule } from '../system-config/system-config.module';
import { AiModule } from '../ai/ai.module';
import { ProjectModule } from '../project/project.module';

/**
 * Module managing background scheduler operations, including cron setup and execution
 * of automated status auditing.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Project,
      Allocation,
      Timesheet,
    ]),
    forwardRef(() => SystemConfigModule),
    forwardRef(() => AiModule),
    forwardRef(() => ProjectModule),
  ],
  providers: [
    SchedulerService,
    TimesheetAuditService,
    ProjectRiskAuditService,
  ],
  exports: [
    SchedulerService,
    TimesheetAuditService,
    ProjectRiskAuditService,
  ],
})
export class SchedulerModule { }