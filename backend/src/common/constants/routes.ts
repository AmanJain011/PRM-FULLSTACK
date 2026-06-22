/**
 * Centralized API routes definitions for the PRM application.
 * Prevents hardcoding of URLs.
 */
export const API_ROUTES = {
  PREFIX: 'api',
  AUTH: {
    BASE: 'auth',
    LOGIN: 'login',
    REQUEST_OTP: 'request-otp',
    FORGOT_PASSWORD: 'forgot-password',
    CHANGE_PASSWORD: 'change-password',
  },
  USERS: {
    BASE: 'users',
    RESET_PASSWORD: ':id/reset-password',
    DEACTIVATE: ':id/deactivate',
    REACTIVATE: ':id/reactivate',
    PROFILE: ':id/profile',
    SKILLS: ':id/skills',
    SKILLS_DELETE: ':id/skills/:skillId',
    DEPARTMENTS: ':id/departments',
    DEPARTMENTS_DELETE: ':id/departments/:departmentId',
  },
  PROJECTS: {
    BASE: 'projects',
    DETAIL: ':id',
    MILESTONES: ':id/milestones',
    MILESTONES_DETAIL: ':id/milestones/:milestoneId',
    MEMBERS: ':id/members',
    MEMBERS_DETAIL: ':id/members/:userId',
  },
  ALLOCATIONS: {
    BASE: 'allocations',
    DETAIL: ':id',
  },
  TIMESHEETS: {
    BASE: 'timesheets',
    SUBMIT: 'submit',
    APPROVE: ':id/approve',
    REJECT: ':id/reject',
    PENDING: 'pending',
  },
  CONFIG: {
    BASE: 'config',
  },
  AI: {
    BASE: 'ai',
    ALLOCATION_RECOMMEND: 'recommend-allocations',
    CHAT: 'chat',
  },
  DASHBOARD: {
    BASE: 'dashboard',
    STATS: 'stats',
  },
  TAGS: {
    AUTH: 'Authentication',
    USERS: 'Admin - User Management',
    PROJECTS: 'Admin/Manager - Project Management',
    ALLOCATIONS: 'Admin - Allocation Management',
    TIMESHEETS: 'Employee/Manager - Timesheet Management',
    CONFIG: 'System Configuration',
    AI: 'AI Assistance',
    DASHBOARD: 'Dashboard Metrics',
  },
};
