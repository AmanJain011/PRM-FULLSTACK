import { IsNotEmpty, IsString, MinLength, IsOptional, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SkillMatchDto {
  @ApiProperty({
    description: 'A detailed description of the project resource requirement (e.g. Needs a Senior Backend Developer who knows NestJS and databases).',
    example: 'Require a Senior Backend developer experienced in NestJS and TypeORM to redesign DB schemas.',
    minLength: 10,
  })
  @IsNotEmpty({ message: 'Requirement description is required' })
  @IsString({ message: 'Requirement description must be a string' })
  @MinLength(10, { message: 'Requirement description must be at least 10 characters long' })
  requirement_description: string;

  @ApiProperty({
    description: 'Optional expected hours needed per week from the resource (1 to 40). If provided, filters out candidates whose remaining capacity is insufficient.',
    example: 20,
    required: false,
    minimum: 1,
    maximum: 40,
  })
  @IsOptional()
  @IsInt({ message: 'Hours needed must be an integer' })
  @Min(1, { message: 'Hours needed must be at least 1 hour' })
  @Max(40, { message: 'Hours needed cannot exceed 40 hours' })
  hours_needed?: number;
}