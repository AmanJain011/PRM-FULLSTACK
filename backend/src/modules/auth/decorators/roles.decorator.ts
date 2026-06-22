import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Custom decorator attaching authorization role codes (strings) to handlers.
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
