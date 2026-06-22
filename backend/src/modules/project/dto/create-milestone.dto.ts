import { IsNotEmpty, IsString, IsEnum, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MilestoneStatus } from '@modules/project/entities/milestone.entity';

export class CreateMilestoneDto {
  @ApiProperty({
    description: 'The title/name of the milestone',
    example: 'Database Schema Design Complete',
  })
  @IsNotEmpty({ message: 'Milestone title is required' })
  @IsString({ message: 'Milestone title must be a string' })
  title: string;

  @ApiProperty({
    description: 'The expected due date of the milestone (ISO Date String)',
    example: '2026-06-15T00:00:00.000Z',
  })
  @IsNotEmpty({ message: 'Due date is required' })
  @IsDateString({}, { message: 'Due date must be a valid ISO date string' })
  due_date: string;

  @ApiProperty({
    description: 'The initial status of the milestone',
    enum: MilestoneStatus,
    example: MilestoneStatus.NOT_STARTED,
  })
  @IsNotEmpty({ message: 'Milestone status is required' })
  @IsEnum(MilestoneStatus, { message: 'Status must be NOT_STARTED, IN_PROGRESS, or DONE' })
  status: MilestoneStatus;
}
