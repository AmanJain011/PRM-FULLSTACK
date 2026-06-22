import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimesheetService } from './timesheet.service';
import { TimesheetController } from './timesheet.controller';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { TimesheetEntry } from '@modules/timesheet/entities/timesheet-entry.entity';
import { ActivityTag } from '@modules/timesheet/entities/activity-tag.entity';
import { EntryActivityTag } from '@modules/timesheet/entities/entry-activity-tag.entity';
import { User } from '@modules/user/entities/user.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Project } from '@modules/project/entities/project.entity';
import { SystemConfigModule } from '../system-config/system-config.module';

/**
 * NestJS Module managing weekly hours logging, approvals, and activity mapping.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Timesheet,
      TimesheetEntry,
      ActivityTag,
      EntryActivityTag,
      User,
      Allocation,
      Project,
    ]),
    SystemConfigModule,
  ],
  controllers: [TimesheetController],
  providers: [TimesheetService],
  exports: [TimesheetService],
})
export class TimesheetModule { }
