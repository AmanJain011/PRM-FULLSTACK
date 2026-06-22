import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AllocationService } from './allocation.service';
import { AllocationController } from './allocation.controller';
import { Allocation } from '@modules/allocation/entities/allocation.entity';
import { User } from '@modules/user/entities/user.entity';
import { Project } from '@modules/project/entities/project.entity';
import { AllocationRepository } from './repositories/allocation.repository';

/**
 * NestJS Module managing member allocations to projects.
 */
@Module({
  imports: [TypeOrmModule.forFeature([Allocation, User, Project])],
  controllers: [AllocationController],
  providers: [
    AllocationService,
    AllocationRepository,
  ],
  exports: [
    AllocationService,
    AllocationRepository,
  ],
})
export class AllocationModule { }
