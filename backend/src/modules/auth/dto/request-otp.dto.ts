import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestOtpDto {
  @ApiProperty({
    description: 'The username to request an OTP for',
    example: 'admin',
  })
  @IsNotEmpty({ message: 'Username is required' })
  @IsString()
  username: string;
}
