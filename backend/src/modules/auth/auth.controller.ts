import {
  Body,
  UseGuards,
  HttpStatus,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RequestOtpDto } from './dto/request-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { PrmController } from '../../common/decorators/controller.decorator';
import { PrmEndpoint } from '../../common/decorators/endpoint.decorator';
import { API_ROUTES } from '../../common/constants/routes';
import { SYSTEM_MESSAGES } from '../../common/constants/messages';

/**
 * Controller handling authentication features including login, password reset,
 * and OTP request flows.
 */
@PrmController(API_ROUTES.TAGS.AUTH, API_ROUTES.PREFIX + '/' + API_ROUTES.AUTH.BASE, false)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Endpoint for user login with credentials.
   * 
   * @param loginDto - Username and Password credentials payload
   * @returns JWT access token and basic user session details
   */
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.AUTH.LOGIN,
    summary: 'User Login',
    description: 'Authenticates a user via username and password. Returns a JWT access token and information about whether a password change is forced.',
    statusCode: HttpStatus.OK,
    responses: [
      {
        status: HttpStatus.OK,
        description: 'Successfully authenticated. Returns access_token and user info.',
      },
      {
        status: HttpStatus.UNAUTHORIZED,
        description: SYSTEM_MESSAGES.ERROR.INVALID_CREDENTIALS,
      },
    ],
  })
  async login(@Body(new ValidationPipe({ whitelist: true })) loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  /**
   * Endpoint to request OTP to user email.
   * 
   * @param requestOtpDto - Payload containing username
   * @returns Operation success status
   */
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.AUTH.REQUEST_OTP,
    summary: 'Request OTP',
    description: 'Generates and sends an OTP to the user\'s registered email address.',
    statusCode: HttpStatus.OK,
    responses: [
      {
        status: HttpStatus.OK,
        description: SYSTEM_MESSAGES.SUCCESS.OTP_SENT,
      },
    ],
  })
  async requestOtp(@Body(new ValidationPipe({ whitelist: true })) requestOtpDto: RequestOtpDto) {
    return this.authService.requestOtp(requestOtpDto);
  }

  /**
   * Endpoint to reset user password using OTP.
   * 
   * @param resetPasswordDto - Payload with username, OTP, and new password details
   * @returns Operation success status
   */
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.AUTH.FORGOT_PASSWORD,
    summary: 'Reset Forgot Password',
    description: 'Resets a forgotten password using a valid OTP.',
    statusCode: HttpStatus.OK,
    responses: [
      {
        status: HttpStatus.OK,
        description: SYSTEM_MESSAGES.SUCCESS.PASSWORD_RESET,
      },
      {
        status: HttpStatus.BAD_REQUEST,
        description: SYSTEM_MESSAGES.ERROR.OTP_INVALID,
      },
    ],
  })
  async forgotPassword(@Body(new ValidationPipe({ whitelist: true })) resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  /**
   * Endpoint to change user password while authenticated.
   * 
   * @param user - Request user metadata loaded by JWT Guard
   * @param changePasswordDto - Payload containing OTP verification and new password
   * @returns Operation success status
   */
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.AUTH.CHANGE_PASSWORD,
    summary: 'Change Password (Forced/Regular)',
    description: 'Allows an authenticated user to change their password. If the change was forced, it removes the forced flag allowing them access to other endpoints.',
    statusCode: HttpStatus.OK,
    responses: [
      {
        status: HttpStatus.OK,
        description: SYSTEM_MESSAGES.SUCCESS.PASSWORD_CHANGED,
      },
      {
        status: HttpStatus.BAD_REQUEST,
        description: SYSTEM_MESSAGES.ERROR.PASSWORD_MISMATCH,
      },
      {
        status: HttpStatus.FORBIDDEN,
        description: SYSTEM_MESSAGES.ERROR.UNAUTHORIZED,
      },
    ],
  })
  async changePassword(
    @CurrentUser() user: any,
    @Body(new ValidationPipe({ whitelist: true })) changePasswordDto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(user.id, changePasswordDto);
  }
}
