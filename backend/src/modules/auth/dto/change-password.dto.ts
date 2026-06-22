import { IsNotEmpty, IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordDto {
  @ApiProperty({
    description: 'The new password to set. Must be at least 8 characters long and contain at least one uppercase letter and one number.',
    example: 'AdminNew@1234',
    minLength: 8,
  })
  @IsNotEmpty({ message: 'New password is required' })
  @IsString({ message: 'New password must be a string' })
  @MinLength(8, { message: 'New password must be at least 8 characters long' })
  @Matches(/^(?=.*[allocation-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'New password must contain at least one uppercase letter and one number',
  })
  newPassword: string;

  @ApiProperty({
    description: 'The OTP sent to the user',
    example: '123456',
  })
  @IsNotEmpty({ message: 'OTP is required' })
  @IsString()
  otp: string;

  @ApiProperty({
    description: 'Must match the new password exactly.',
    example: 'AdminNew@1234',
  })
  @IsNotEmpty({ message: 'Confirm password is required' })
  @IsString({ message: 'Confirm password must be a string' })
  confirmPassword: string;
}
