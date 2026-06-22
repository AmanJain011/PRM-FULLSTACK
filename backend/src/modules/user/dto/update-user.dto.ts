import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Data Transfer Object for updating user details.
 */
export class UpdateUserDto {
  @ApiProperty({
    description: 'The primary role code assigned to the user',
    example: 'EMPLOYEE',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Role must be a string' })
  role?: string;

  @ApiProperty({
    description: 'The full legal name of the user',
    example: 'John Doe',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Full name must be a string' })
  full_name?: string;

  @ApiProperty({
    description: 'The name of the department the user belongs to',
    example: 'Engineering',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Department must be a string' })
  department?: string;

  @ApiProperty({
    description: 'The corporate role/designation of the user',
    example: 'Senior Backend Developer',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Designation must be a string' })
  designation?: string;

  @ApiProperty({
    description: 'The email address of the user',
    example: 'john.doe@prm.com',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Email must be a string' })
  email?: string;
}
