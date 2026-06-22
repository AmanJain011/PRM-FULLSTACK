import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MilestoneStatus } from '@modules/project/entities/milestone.entity';

export class UpdateMilestoneDto {
  @ApiProperty({
    description: 'The title/name of the milestone',
    example: 'Database Schema Design Complete',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Milestone title must be a string' })
  title?: string;

  @ApiProperty({
    description: 'The expected due date of the milestone (ISO Date String)',
    example: '2026-06-15T00:00:00.000Z',
    required: false,
  })
  @IsOptional()
  @IsDateString({}, { message: 'Due date must be a valid ISO date string' })
  due_date?: string;

  @ApiProperty({
    description: 'The status of the milestone',
    enum: MilestoneStatus,
    example: MilestoneStatus.IN_PROGRESS,
    required: false,
  })
  @IsOptional()
  @IsEnum(MilestoneStatus, { message: 'Status must be NOT_STARTED, IN_PROGRESS, or DONE' })
  status?: MilestoneStatus;
}
