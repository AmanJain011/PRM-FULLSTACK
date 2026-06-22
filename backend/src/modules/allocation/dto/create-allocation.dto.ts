import { IsNotEmpty, IsInt, Min, Max, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAllocationDto {
  @ApiProperty({
    description: 'The ID of the Employee profile to be allocated',
    example: 1,
  })
  @IsNotEmpty({ message: 'Employee ID is required' })
  @IsInt({ message: 'Employee ID must be an integer' })
  employee_id: number;

  @ApiProperty({
    description: 'The ID of the Project to allocate the employee to',
    example: 1,
  })
  @IsNotEmpty({ message: 'Project ID is required' })
  @IsInt({ message: 'Project ID must be an integer' })
  project_id: number;

  @ApiProperty({
    description: 'The percentage utilization of the employee on this project (1 to 100)',
    example: 50,
    minimum: 1,
    maximum: 100,
  })
  @IsNotEmpty({ message: 'Utilisation percentage is required' })
  @IsInt({ message: 'Utilisation percentage must be an integer' })
  @Min(1, { message: 'Utilisation percentage must be at least 1%' })
  @Max(100, { message: 'Utilisation percentage cannot exceed 100%' })
  utilisation_percentage: number;

  @ApiProperty({
    description: 'The start date of the allocation (ISO Date String)',
    example: '2026-06-01T00:00:00.000Z',
  })
  @IsNotEmpty({ message: 'From date is required' })
  @IsDateString({}, { message: 'From date must be a valid ISO date string' })
  from_date: string;

  @ApiProperty({
    description: 'The expected end date of the allocation (ISO Date String)',
    example: '2026-12-31T00:00:00.000Z',
  })
  @IsNotEmpty({ message: 'To date is required' })
  @IsDateString({}, { message: 'To date must be a valid ISO date string' })
  to_date: string;
}
