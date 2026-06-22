import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Data Transfer Object for adding a Skill to a user profile.
 */
export class AddSkillDto {
  @ApiProperty({
    description: 'The name of the skill',
    example: 'NestJS',
  })
  @IsNotEmpty({ message: 'Skill name is required' })
  @IsString({ message: 'Skill name must be a string' })
  skill_name: string;

  @ApiProperty({
    description: 'The domain/category of the skill',
    example: 'Backend',
  })
  @IsNotEmpty({ message: 'Category is required' })
  @IsString({ message: 'Category must be a string' })
  category: string;

  @ApiProperty({
    description: 'The proficiency level of the employee in this skill',
    example: 'Intermediate',
  })
  @IsNotEmpty({ message: 'Proficiency level is required' })
  @IsString({ message: 'Proficiency level must be a string' })
  proficiency_level: string;
}
