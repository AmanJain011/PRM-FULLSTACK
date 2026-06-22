import {
  IsNotEmpty,
  IsDateString,
  IsArray,
  ValidateNested,
  IsInt,
  Min,
  Max,
  IsString,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Data Transfer Object for a single logged timesheet entry.
 */
export class SubmitTimesheetEntryDto {
  @ApiProperty({
    description: 'The Project ID to log hours against',
    example: 1,
  })
  @IsNotEmpty({ message: 'Project ID is required' })
  @IsInt({ message: 'Project ID must be an integer' })
  project_id: number;

  @ApiProperty({
    description: 'The number of hours worked on this project in the week',
    example: 20,
    minimum: 1,
    maximum: 40,
  })
  @IsNotEmpty({ message: 'Hours worked is required' })
  @Min(1, { message: 'Hours worked must be at least 1 hour' })
  @Max(40, { message: 'Hours worked cannot exceed 40 hours' })
  hours_worked: number;

  @ApiProperty({
    description: 'Optional description of tasks completed',
    example: 'Migrated legacy database tables to unified postgres entity relations.',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  description?: string;

  @ApiProperty({
    description: 'Optional categorization activity tags mapping to skills (e.g. backend, ui)',
    example: ['backend', 'nestjs'],
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray({ message: 'Activity tags must be an array of strings' })
  @IsString({ each: true, message: 'Each activity tag must be a string' })
  activity_tags?: string[];
}

/**
 * Data Transfer Object representing a weekly timesheet log submission.
 */
export class SubmitTimesheetDto {
  @ApiProperty({
    description: 'The week start date of the timesheet (must be a Monday, ISO Date String)',
    example: '2026-06-01T00:00:00.000Z',
  })
  @IsNotEmpty({ message: 'Week start date is required' })
  @IsDateString({}, { message: 'Week start date must be a valid ISO date string' })
  week_start_date: string;

  @ApiProperty({
    description: 'The set of project hours logged for this week',
    type: [SubmitTimesheetEntryDto],
  })
  @IsNotEmpty({ message: 'Entries are required' })
  @IsArray({ message: 'Entries must be an array' })
  @ValidateNested({ each: true })
  @Type(() => SubmitTimesheetEntryDto)
  entries: SubmitTimesheetEntryDto[];
}
