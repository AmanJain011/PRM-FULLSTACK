import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from '@modules/project/entities/project.entity';
import { EmailService } from '../../core/email/email.service';
import { AiService } from '../ai/ai.service';
import { ProjectService } from '../project/project.service';
import { PROJECT_HEALTH } from '../../common/constants/statuses';

const DEFAULT_AI_RISK_SUMMARY = 'No detailed risk explanation is available at this moment.';
const AI_SKILL_MATCH_HOURS_NEEDED = 10;
const DEFAULT_PROJECT_HEALTH = 'Green (ON_TRACK)';

@Injectable()
export class ProjectRiskAuditService {
  private readonly logger = new Logger(ProjectRiskAuditService.name);

  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    private readonly emailService: EmailService,
    @Inject(forwardRef(() => AiService))
    private readonly aiService: AiService,
    @Inject(forwardRef(() => ProjectService))
    private readonly projectService: ProjectService,
  ) {}

  /**
   * Evaluates project health and automatically triggers PM alerts on Green/Amber -> Red transition.
   */
  async runProjectRiskHealthAlerts(): Promise<void> {
    this.logger.log('Auditing project health status transitions...');
    const projects = await this.projectRepository.find({
      relations: {
        manager: true,
        milestones: true,
        allocations: {
          user: true,
        },
      },
    });

    for (const project of projects) {
      await this.checkProjectHealthTransition(project);
    }
  }

  /**
   * Checks the health transition of a single project and triggers alerts if necessary.
   */
  private async checkProjectHealthTransition(project: Project): Promise<void> {
    const oldHealth = project.health_status || DEFAULT_PROJECT_HEALTH;
    const computedHealth = await this.projectService.computeProjectHealth(project);
    const newHealth = computedHealth.health_status;

    if (oldHealth === newHealth) {
      return;
    }

    this.logger.log(`Project "${project.name}" health transitioned from "${oldHealth}" to "${newHealth}".`);
    project.health_status = newHealth;
    await this.projectRepository.save(project);

    if (newHealth === PROJECT_HEALTH.AT_RISK) {
      await this.handleProjectAtRisk(project, computedHealth, newHealth);
    }
  }

  /**
   * Handles actions required when a project transitions to the AT_RISK health state.
   */
  private async handleProjectAtRisk(project: Project, computedHealth: any, newHealth: string): Promise<void> {
    if (!project.manager) {
      this.logger.warn(`Project "${project.name}" transitioned to AT_RISK health but has no manager assigned.`);
      return;
    }

    const pmUsername = project.manager.username;
    this.logger.log(`Sending AT_RISK health alert email to PM "${pmUsername}" for project "${project.name}"...`);

    const riskSummary = await this.fetchAiRiskSummary(Number(project.id));
    const recommendedResources = await this.fetchAiSkillMatch(project, computedHealth.milestoneWarnings || []);

    await this.emailService.sendProjectAtRiskAlert(
      project.manager.email,
      project.manager.full_name || pmUsername,
      {
        id: Number(project.id),
        name: project.name,
        code: project.code,
        status: project.status,
      },
      newHealth,
      riskSummary,
      recommendedResources,
    );
  }

  /**
   * Fetches AI-generated risk summary for a project, falling back to a default message on failure.
   */
  private async fetchAiRiskSummary(projectId: number): Promise<string> {
    try {
      const riskSummaryResponse = await this.aiService.getProjectRiskSummary(projectId);
      return riskSummaryResponse.riskSummary;
    } catch (error) {
      this.logger.error(`Failed to generate AI risk summary for project ${projectId}:`, error);
      return DEFAULT_AI_RISK_SUMMARY;
    }
  }

  /**
   * Runs AI skill matching to identify support resources for a project, returning empty array on failure.
   */
  private async fetchAiSkillMatch(project: Project, milestoneWarnings: string[]): Promise<any[]> {
    try {
      const milestoneWarningsText = milestoneWarnings.join(', ');
      const requirementDescription = `Skill match candidates to help with project "${project.name}" (Description: ${project.description || 'N/A'}) which is currently at risk. Overdue items or project concerns: ${milestoneWarningsText || 'milestones are delayed'}.`;

      return await this.aiService.skillMatch({
        requirement_description: requirementDescription,
        hours_needed: AI_SKILL_MATCH_HOURS_NEEDED,
      });
    } catch (error) {
      this.logger.error(`Failed to run AI skill matching for project risk alert ${project.id}:`, error);
      return [];
    }
  }
}
