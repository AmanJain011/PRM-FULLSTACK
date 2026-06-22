/**
 * Centralized email template and SMTP default constants for the PRM application.
 * Use these instead of hardcoding email subjects, bodies, and SMTP host defaults.
 */
export const EMAIL = {
  /** Default SMTP server settings when env vars are not configured */
  SMTP_DEFAULTS: {
    HOST: 'smtp.gmail.com',
    PORT: 587,
    SECURE: false,
  },

  DEFAULT_FROM: 'PRM System <no-reply@prm-system.com>',

  ACCENT_COLORS: {
    BLUE: '#3b82f6',
    RED: '#ef4444',
    ORANGE: '#f97316',
    GREEN: '#10b981',
  },

  SUBJECTS: {
    TIMESHEET_REMINDER: (week_start: string): string => `[ACTION REQUIRED] Timesheet Submission Pending - Week of ${week_start}`,
    FREEZE_WARNING: (week_start: string): string => `[URGENT] Timesheet Access Restrained - Week of ${week_start}`,
    FREEZE_MANAGER: (employeeName: string): string => `[ALERT] Subordinate Timesheet Frozen: ${employeeName}`,
    TIMESHEET_RESTORED: 'Timesheet Submission Access Restored',
    PROJECT_AT_RISK: (projectName: string): string => `[WARNING] Project Health Marked At Risk: "${projectName}"`,
  },

  TITLES: {
    TIMESHEET_REMINDER: (reminderNumber: number): string => `Timesheet Reminder ${reminderNumber}`,
    FREEZE_WARNING: 'Timesheet Access Frozen',
    FREEZE_MANAGER: 'Subordinate Account Frozen',
    TIMESHEET_RESTORED: 'Access Restored',
    PROJECT_AT_RISK: 'Project Health Alert',
  },

  /** OTP password-reset email content */
  OTP_MAIL: {
    FROM_LABEL: 'PRM System',
    SUBJECT: 'Your Password Reset OTP',

    /** Plain-text body */
    TEXT: (otp: string): string =>
      `Your OTP for password reset is: ${otp}. It will expire in 10 minutes.`,

  },
} as const;
