/**
 * Centralized numeric defaults and application configuration constants for the PRM application.
 * Use these instead of hardcoding magic numbers or string defaults across services.
 */
export const APP_CONFIG = {
  PORT: 3001,
  BCRYPT_SALT_ROUNDS: 10,
  OTP_DIGITS: 6,
  OTP_EXPIRY_MINUTES: 10,
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_MINUTES: 15,
  DEFAULT_MAX_WEEKLY_HOURS: 40,
  DEFAULT_CRON_INTERVAL: '0 0 * * *',
  SCHEDULER_JOB_NAME: 'dynamic_background_scheduler',
  DEFAULT_LLM_HEADER: 'apikey',
  DEFAULT_LLM_PROVIDER: 'gemini',
  TOTAL_CAPACITY_PERCENTAGE: 100,
  DEFAULT_CAPACITY_FALLBACK: 100,
  JSON_INDENTATION_SPACES: 2,
  TIME_MIDNIGHT: {
    HOUR: 0,
    MINUTE: 0,
    SECOND: 0,
    MILLISECOND: 0,
  },
} as const;