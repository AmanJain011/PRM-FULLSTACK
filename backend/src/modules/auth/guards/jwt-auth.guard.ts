import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    if (err || !user) {
      throw err || new UnauthorizedException('Invalid or expired token');
    }

    /** If password change is forced, restrict all endpoints except password change */
    const request = context.switchToHttp().getRequest();
    const isChangePasswordRoute = request.url.includes('/api/auth/change-password');
    const isLogoutRoute = request.url.includes('/api/auth/logout');

    if (user.force_password_change && !isChangePasswordRoute && !isLogoutRoute) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'Forbidden',
        message: 'Password change is forced on first login',
        code: 'FORCE_PASSWORD_CHANGE',
      });
    }

    return user;
  }
}