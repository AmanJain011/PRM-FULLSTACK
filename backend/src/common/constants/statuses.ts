/**
 * Centralized status string constants for the PRM application.
 * Use these instead of hardcoding status strings like 'ALLOCATED', 'BENCH', 'ON_TRACK', etc.
 * NOTE: Entity-level statuses (ProjectStatus, TimesheetStatus, MilestoneStatus) are
 * already defined as TypeORM enums in the entity files — use those enums directly.
 * This file covers cross-cutting runtime statuses not tied to a single entity enum.
 */
export const EMPLOYEE_STATUS = {
  ALLOCATED: 'ALLOCATED',
  BENCH:     'BENCH',
} as const;

export const PROJECT_HEALTH = {
  ON_TRACK:  'ON_TRACK',
  ATTENTION: 'ATTENTION',
  AT_RISK:   'AT_RISK',
} as const;

export type EmployeeStatus   = (typeof EMPLOYEE_STATUS)[keyof typeof EMPLOYEE_STATUS];
export type ProjectHealthStatus = (typeof PROJECT_HEALTH)[keyof typeof PROJECT_HEALTH];
