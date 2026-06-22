/**
 * Centralized role code constants for the PRM application.
 * Use these instead of hardcoding role strings like 'EMPLOYEE', 'MANAGER', 'ADMIN'.
 */
export const ROLES = {
  EMPLOYEE: 'EMPLOYEE',
  MANAGER:  'MANAGER',
  ADMIN:    'ADMIN',
} as const;

export type RoleCode = (typeof ROLES)[keyof typeof ROLES];
