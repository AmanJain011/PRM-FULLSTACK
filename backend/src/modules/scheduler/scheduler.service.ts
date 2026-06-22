import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Inject, forwardRef } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { SystemConfigService } from '../system-config/system-config.service';
import { APP_CONFIG } from '../../common/constants/config';
import { TimesheetAuditService } from './timesheet-audit.service';
import { ProjectRiskAuditService } from './project-risk-audit.service';

const SCHEDULER_CRON_TYPE = 'cron';

@Injectable()
export class SchedulerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SchedulerService.name);
  private cronJob: CronJob | null = null;

  constructor(
    @Inject(forwardRef(() => SystemConfigService))
    private readonly systemConfigService: SystemConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly timesheetAuditService: TimesheetAuditService,
    private readonly projectRiskAuditService: ProjectRiskAuditService,
  ) { }

  async onModuleInit() {
    await this.setupScheduler();
  }

  onModuleDestroy() {
    this.stopScheduler();
  }

  /**
   * Resets and registers the background cron job dynamically using the configured interval.
   */
  async setupScheduler() {
    const config = await this.systemConfigService.getConfig();
    const interval = config.scheduler_interval || APP_CONFIG.DEFAULT_CRON_INTERVAL;

    this.logger.log(`Registering background scheduler CronJob with interval expression: "${interval}"`);

    this.stopScheduler();

    try {
      this.cronJob = new CronJob(interval, async () => {
        await this.runOperationalAudits();
      });

      this.schedulerRegistry.addCronJob(APP_CONFIG.SCHEDULER_JOB_NAME, this.cronJob);
      this.cronJob.start();
    } catch (error) {
      this.logger.error(`Failed to register dynamic cron job with expression "${interval}":`, error);
    }
  }

  /**
   * Stops the background scheduler and deletes it from Nest's scheduler registry.
   */
  stopScheduler() {
    try {
      if (this.schedulerRegistry.doesExist(SCHEDULER_CRON_TYPE, APP_CONFIG.SCHEDULER_JOB_NAME)) {
        this.schedulerRegistry.deleteCronJob(APP_CONFIG.SCHEDULER_JOB_NAME);
      }
    } catch (error) {
      // Ignored
    }

    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
    }
  }

  /**
   * Runs timesheet audits and project health transition checks.
   */
  async runOperationalAudits() {
    this.logger.log('Starting scheduled operational audits for notifications & restrictions...');
    try {
      await this.timesheetAuditService.runTimesheetRemindersAndFreezes();
      await this.projectRiskAuditService.runProjectRiskHealthAlerts();
      this.logger.log('Scheduled operational audits completed successfully.');
    } catch (error) {
      this.logger.error('Error during scheduled operational audits:', error);
    }
  }
}