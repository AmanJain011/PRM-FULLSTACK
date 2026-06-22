import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { ProjectModule } from './modules/project/project.module';
import { AllocationModule } from './modules/allocation/allocation.module';
import { TimesheetModule } from './modules/timesheet/timesheet.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { EmailModule } from './core/email/email.module';
import { AiModule } from './modules/ai/ai.module';
import { SystemConfigModule } from './modules/system-config/system-config.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { User } from '@modules/user/entities/user.entity';
import { UserSecurity } from '@modules/user/entities/user-security.entity';
import { PasswordHistory } from '@modules/user/entities/password-history.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';
import { Department } from '@modules/user/entities/department.entity';
import { UserDepartment } from '@modules/user/entities/user-department.entity';
import { SkillCategory } from '@modules/user/entities/skill-category.entity';
import { Skill } from '@modules/user/entities/skill.entity';
import { UserSkill } from '@modules/user/entities/user-skill.entity';
import { Project } from '@modules/project/entities/project.entity';
import { ProjectMemberRole } from '@modules/project/entities/project-member-role.entity';
import { ProjectMember } from '@modules/project/entities/project-member.entity';
import { Milestone } from '@modules/project/entities/milestone.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { TimesheetEntry } from '@modules/timesheet/entities/timesheet-entry.entity';
import { ActivityTag } from '@modules/timesheet/entities/activity-tag.entity';
import { EntryActivityTag } from '@modules/timesheet/entities/entry-activity-tag.entity';
import { SystemConfiguration } from '@modules/system-config/entities/system-configuration.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false, // Required for Neon
      },
      entities: [
        User,
        UserSecurity,
        PasswordHistory,
        UserRole,
        Department,
        UserDepartment,
        SkillCategory,
        Skill,
        UserSkill,
        Project,
        ProjectMemberRole,
        ProjectMember,
        Milestone,
        Allocation,
        Timesheet,
        TimesheetEntry,
        ActivityTag,
        EntryActivityTag,
        SystemConfiguration,
      ],
      synchronize: true,
    }),
    AuthModule,
    UserModule,
    ProjectModule,
    AllocationModule,
    TimesheetModule,
    SchedulerModule,
    EmailModule,
    AiModule,
    SystemConfigModule,
    DashboardModule,
  ],
})
export class AppModule {}
