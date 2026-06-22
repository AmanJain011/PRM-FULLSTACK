import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as fs from 'fs';
import * as path from 'path';
import * as handlebars from 'handlebars';
import { EMAIL } from '../../common/constants/email';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const host = process.env.SMTP_HOST;
    const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : EMAIL.SMTP_DEFAULTS.PORT;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host && user && pass) {
      this.logger.log(`Initializing SMTP transport for ${host}:${port}...`);
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    } else {
      this.logger.warn(
        'SMTP credentials not fully configured (SMTP_HOST, SMTP_USER, SMTP_PASS). Falling back to mock email logging.',
      );
    }
  }

  /**
   * Generic sender. If transporter is unconfigured, logs to terminal.
   */
  async sendHtmlEmail(to: string, subject: string, html: string, from?: string, text?: string): Promise<boolean> {
    const finalFrom = from || process.env.SMTP_FROM || EMAIL.DEFAULT_FROM;
    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from: finalFrom,
          to,
          subject,
          html,
          ...(text ? { text } : {}),
        });
        this.logger.log(`Email successfully sent to ${to}. Message ID: ${info.messageId}`);
        return true;
      } catch (error) {
        this.logger.error(`Failed to send email to ${to}:`, error);
        return false;
      }
    } else {
      this.logger.log(`[MOCK EMAIL SENT]
=========================================
TO: ${to}
FROM: ${finalFrom}
SUBJECT: ${subject}
TEXT: ${text || 'N/A'}
BODY: (HTML Content omitted, check logs for snippet)
=========================================`);
      return true;
    }
  }

  /**
   * Helper to load, compile, and wrap body templates inside the layout wrapper.
   */
  private compileTemplate(templateName: string, title: string, accentColor: string, context: any): string {
    const layoutPath = path.join(__dirname, 'templates', 'layout.hbs');
    const layoutSource = fs.readFileSync(layoutPath, 'utf8');
    const layoutTemplate = handlebars.compile(layoutSource);

    const bodyPath = path.join(__dirname, 'templates', `${templateName}.hbs`);
    const bodySource = fs.readFileSync(bodyPath, 'utf8');
    const bodyTemplate = handlebars.compile(bodySource);

    const bodyHtml = bodyTemplate(context);
    return layoutTemplate({
      title,
      accentColor,
      body: bodyHtml,
    });
  }

  /**
   * Notification 1: Timesheet Reminder 1 & 2
   */
  async sendTimesheetReminder(to: string, name: string, week_start: string, reminderNumber: number): Promise<boolean> {
    const title = EMAIL.TITLES.TIMESHEET_REMINDER(reminderNumber);
    const subject = EMAIL.SUBJECTS.TIMESHEET_REMINDER(week_start);
    const accentColor = EMAIL.ACCENT_COLORS.BLUE;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const html = this.compileTemplate('timesheet-reminder', title, accentColor, {
      name,
      reminderNumber,
      week_start,
      frontendUrl,
    });

    return this.sendHtmlEmail(to, subject, html);
  }

  /**
   * Notification 1: Timesheet Freeze warning (To Employee)
   */
  async sendTimesheetFreezeWarning(to: string, name: string, week_start: string, managerName?: string): Promise<boolean> {
    const title = EMAIL.TITLES.FREEZE_WARNING;
    const subject = EMAIL.SUBJECTS.FREEZE_WARNING(week_start);
    const accentColor = EMAIL.ACCENT_COLORS.RED;

    const html = this.compileTemplate('timesheet-freeze-warning', title, accentColor, {
      name,
      week_start,
      managerName,
    });

    return this.sendHtmlEmail(to, subject, html);
  }

  /**
   * Notification 1: Timesheet Freeze warning (To Manager)
   */
  async sendTimesheetFreezeManagerNotice(
    to: string,
    managerName: string,
    employeeName: string,
    week_start: string,
  ): Promise<boolean> {
    const title = EMAIL.TITLES.FREEZE_MANAGER;
    const subject = EMAIL.SUBJECTS.FREEZE_MANAGER(employeeName);
    const accentColor = EMAIL.ACCENT_COLORS.ORANGE;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const html = this.compileTemplate('timesheet-freeze-manager-notice', title, accentColor, {
      managerName,
      employeeName,
      week_start,
      frontendUrl,
    });

    return this.sendHtmlEmail(to, subject, html);
  }

  /**
   * Notification 1: Restored access
   */
  async sendTimesheetRestored(to: string, name: string, managerName: string): Promise<boolean> {
    const title = EMAIL.TITLES.TIMESHEET_RESTORED;
    const subject = EMAIL.SUBJECTS.TIMESHEET_RESTORED;
    const accentColor = EMAIL.ACCENT_COLORS.GREEN;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const html = this.compileTemplate('timesheet-restored', title, accentColor, {
      name,
      managerName,
      frontendUrl,
    });

    return this.sendHtmlEmail(to, subject, html);
  }

  /**
   * Notification 2: Project At-Risk PM alert
   */
  async sendProjectAtRiskAlert(
    to: string,
    managerName: string,
    projectDetails: { id: number; name: string; code: string; status: string },
    health_status: string,
    riskSummary: string,
    recommendedResources: Array<{
      employee_id: number;
      full_name: string;
      designation: string;
      match_score: number;
      ai_reasoning: string;
      matched_skills: string[];
      availableCapacity: number;
    }>,
  ): Promise<boolean> {
    const title = EMAIL.TITLES.PROJECT_AT_RISK;
    const subject = EMAIL.SUBJECTS.PROJECT_AT_RISK(projectDetails.name);
    const accentColor = EMAIL.ACCENT_COLORS.RED;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const mappedResources = (recommendedResources || []).map(res => ({
      ...res,
      match_score_pct: Math.round(res.match_score * 100)
    }));

    const html = this.compileTemplate('project-at-risk', title, accentColor, {
      managerName,
      projectName: projectDetails.name,
      projectCode: projectDetails.code,
      projectStatus: projectDetails.status,
      health_status,
      riskSummary,
      recommendedResources: mappedResources,
      frontendUrl,
    });

    return this.sendHtmlEmail(to, subject, html);
  }

  /**
   * Notification: Password Reset OTP
   */
  async sendPasswordResetOtp(to: string, otp: string): Promise<boolean> {
    const subject = EMAIL.OTP_MAIL.SUBJECT;
    const text = EMAIL.OTP_MAIL.TEXT(otp);

    const bodyPath = path.join(__dirname, 'templates', 'password-reset-otp.hbs');
    const bodySource = fs.readFileSync(bodyPath, 'utf8');
    const bodyTemplate = handlebars.compile(bodySource);
    const html = bodyTemplate({ otp });

    const smtpFrom = process.env.SMTP_FROM || EMAIL.DEFAULT_FROM;
    const emailMatch = smtpFrom.match(/<([^>]+)>/);
    const emailAddr = emailMatch ? emailMatch[1] : (process.env.SMTP_USER || 'no-reply@prm-system.com');
    const from = `"${EMAIL.OTP_MAIL.FROM_LABEL}" <${emailAddr}>`;

    return this.sendHtmlEmail(to, subject, html, from, text);
  }
}