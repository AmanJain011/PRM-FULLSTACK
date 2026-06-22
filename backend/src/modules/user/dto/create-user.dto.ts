import { IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Data Transfer Object for creating a User Account.
 */
export class CreateUserDto {
  @ApiProperty({
    description: 'The unique username of the user to be created',
    example: 'john_doe',
    minLength: 3,
  })
  @IsNotEmpty({ message: 'Username is required' })
  @IsString({ message: 'Username must be a string' })
  @MinLength(3, { message: 'Username must be at least 3 characters long' })
  username: string;

  @ApiProperty({
    description: 'The corporate role/designation code assigned to the user',
    example: 'EMPLOYEE',
  })
  @IsNotEmpty({ message: 'Role is required' })
  @IsString({ message: 'Role must be a string' })
  role: string;

  @ApiProperty({
    description: 'The email for OTP verification',
    example: 'user@example.com',
  })
  @IsNotEmpty({ message: 'Email is required' })
  @IsString({ message: 'Email must be a string' })
  email: string;

  @ApiProperty({
    description: 'The unique corporate employee code identifier',
    example: 'EMP1001',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Employee code must be a string' })
  employee_code?: string;

  @ApiProperty({
    description: 'The user\'s full legal name',
    example: 'John Doe',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Full name must be a string' })
  full_name?: string;

  @ApiProperty({
    description: 'The user\'s official corporate designation',
    example: 'Senior Systems Engineer',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Designation must be a string' })
  designation?: string;
}
