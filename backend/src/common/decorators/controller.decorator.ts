import { applyDecorators, Controller, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../modules/auth/guards/roles.guard';

/**
 * Custom controller decorator that combines routing path, Swagger documentation tags,
 * and authentication guards to simplify controllers and follow SRP.
 * 
 * @param tag - The Swagger section tag
 * @param path - The routing path prefix
 * @param secure - Whether to apply JWT and Role authorization guards (defaults to true)
 */
export function PrmController(tag: string, path: string, secure: boolean = true) {
  const decorators = [
    Controller(path),
    ApiTags(tag),
  ];

  if (secure) {
    decorators.push(
      ApiBearerAuth('JWT-auth'),
      UseGuards(JwtAuthGuard, RolesGuard)
    );
  }

  return applyDecorators(...decorators);
}