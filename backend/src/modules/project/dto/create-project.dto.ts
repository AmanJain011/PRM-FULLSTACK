import { IsNotEmpty, IsString, IsOptional, IsEnum, IsDateString, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ProjectStatus } from '@modules/project/entities/project.entity';

export class CreateProjectDto {
  @ApiProperty({
    description: 'The name of the project',
    example: 'PRM Core Redesign',
  })
  @IsNotEmpty({ message: 'Project name is required' })
  @IsString({ message: 'Project name must be a string' })
  name: string;

  @ApiProperty({
    description: 'A detailed description of the project',
    example: 'Modernizing internal PRM systems using NestJS and TypeORM.',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  description?: string;

  @ApiProperty({
    description: 'The starting date of the project (ISO Date String)',
    example: '2026-06-01T00:00:00.000Z',
  })
  @IsNotEmpty({ message: 'Start date is required' })
  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  start_date: string;

  @ApiProperty({
    description: 'The expected ending date of the project (ISO Date String)',
    example: '2026-12-31T00:00:00.000Z',
  })
  @IsNotEmpty({ message: 'End date is required' })
  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  end_date: string;

  @ApiProperty({
    description: 'The current status of the project',
    enum: ProjectStatus,
    example: ProjectStatus.PLANNED,
  })
  @IsNotEmpty({ message: 'Project status is required' })
  @IsEnum(ProjectStatus, { message: 'Status must be PLANNED, ACTIVE, or ON_HOLD' })
  status: ProjectStatus;

  @ApiProperty({
    description: 'The User ID of the Manager assigned to this project',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Manager ID must be an integer' })
  manager_id?: number;

  @ApiProperty({
    description: 'The utilization percentage for the assigned manager (1-100)',
    example: 20,
    required: false,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  manager_allocation_percentage?: number;
}