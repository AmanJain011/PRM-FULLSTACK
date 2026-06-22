import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiService } from './ai.service';
import { AiMockService } from './ai-mock.service';
import { AiController } from './ai.controller';
import { ProjectModule } from '@modules/project/project.module';
import { SystemConfigModule } from '@modules/system-config/system-config.module';
import { User } from '@modules/user/entities/user.entity';
import { Project } from '@modules/project/entities/project.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { Timesheet } from '@modules/timesheet/entities/timesheet.entity';
import { UserSkill } from '@modules/user/entities/user-skill.entity';

/**
 * NestJS Module managing the AI interface (recommendations and chatbot features).
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([User, Project, Allocation, Timesheet, UserSkill]),
    forwardRef(() => ProjectModule),
    forwardRef(() => SystemConfigModule),
  ],
  controllers: [AiController],
  providers: [AiService, AiMockService],
  exports: [AiService, AiMockService],
})
export class AiModule { }