import {
  Injectable,
  NotFoundException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from '@modules/project/entities/project.entity';
import { User } from '@modules/user/entities/user.entity';
import { SkillMatchDto } from '@modules/ai/dto/skill-match.dto';
import { ProjectService } from '@modules/project/project.service';
import { LlmProviderFactory } from '@modules/ai/providers/provider.factory';
import { SystemConfigService } from '@modules/system-config/system-config.service';
import { SYSTEM_MESSAGES } from '@common/constants/messages';
import { ROLES } from '@common/constants/roles';
import { APP_CONFIG } from '@common/constants/config';
import { PROMPTS } from '@common/constants/prompts';
import { AiMockService } from '@modules/ai/ai-mock.service';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @Inject(forwardRef(() => ProjectService))
    private readonly projectService: ProjectService,
    @Inject(forwardRef(() => SystemConfigService))
    private readonly systemConfigService: SystemConfigService,
    private readonly aiMockService: AiMockService,
  ) { }

  /**
   * Helper to consistently reset a Date instance to midnight (00:00:00.000).
   */
  private resetToMidnight(date: Date): Date {
    date.setHours(
      APP_CONFIG.TIME_MIDNIGHT.HOUR,
      APP_CONFIG.TIME_MIDNIGHT.MINUTE,
      APP_CONFIG.TIME_MIDNIGHT.SECOND,
      APP_CONFIG.TIME_MIDNIGHT.MILLISECOND,
    );
    return date;
  }

  /**
   * Evaluates requirements and recommends matched candidates based on dynamic skills and utilization margins.
   */
  async skillMatch(skillMatchDto: SkillMatchDto): Promise<any[]> {
    const { requirement_description, hours_needed } = skillMatchDto;
    this.logger.log(`Executing AI Skill Match request for: "${requirement_description}" (Hours: ${hours_needed || 'N/A'})`);

    const config = await this.systemConfigService.getConfig();
    const maxWeeklyHours = config.max_weekly_hours || APP_CONFIG.DEFAULT_MAX_WEEKLY_HOURS;

    const users = await this.userRepository.find({
      relations: {
        user_roles: { role: true },
        user_departments: { department: true },
        user_skills: {
          skill: {
            category: true,
          },
        },
        allocations: true,
      },
      where: { active: true },
    });

    const now = new Date();
    const today = this.resetToMidnight(new Date());

    const employees = users.filter((user) => {
      return user.user_roles.some((userRole) => {
        return (
          userRole.role.code === ROLES.EMPLOYEE &&
          userRole.effective_from <= now &&
          (!userRole.effective_to || userRole.effective_to >= now)
        );
      });
    });

    const candidates: any[] = [];
    for (const employee of employees) {
      let activeLoad = 0;
      for (const allocation of employee.allocations) {
        const allocationStartDate = this.resetToMidnight(new Date(allocation.from_date));
        const allocationEndDate = this.resetToMidnight(new Date(allocation.to_date));

        if (today >= allocationStartDate && today <= allocationEndDate) {
          activeLoad += Number(allocation.utilization_pct);
        }
      }

      const availableCapacity = APP_CONFIG.TOTAL_CAPACITY_PERCENTAGE - activeLoad;

      if (hours_needed) {
        const minCapacityNeeded = (hours_needed / maxWeeklyHours) * APP_CONFIG.TOTAL_CAPACITY_PERCENTAGE;
        if (availableCapacity < minCapacityNeeded) {
          continue;
        }
      }

      candidates.push({
        id: Number(employee.id),
        full_name: employee.full_name || employee.username,
        department: employee.user_departments[0]?.department?.name || 'N/A',
        designation: employee.designation || 'N/A',
        availableCapacity,
        skills: employee.user_skills.map((userSkill) => ({
          name: userSkill.skill.name,
          category: userSkill.skill.category.name,
          proficiency: userSkill.proficiency_level,
        })),
      });
    }

    const capacityDetails = hours_needed
      ? `Hours needed per week: ${hours_needed} hours (Maximum weekly baseline: ${maxWeeklyHours} hours)`
      : '';
    const candidatesJson = JSON.stringify(candidates, null, APP_CONFIG.JSON_INDENTATION_SPACES);
    const prompt = PROMPTS.SKILL_MATCH_TEMPLATE(requirement_description, capacityDetails, candidatesJson);

    const provider = LlmProviderFactory.create(config);
    if (!provider) {
      this.logger.log(`LLM provider "${config.llm_provider}" is not configured properly. Falling back to mock matching engine.`);
      return this.aiMockService.runMockSkillMatch(requirement_description, candidates);
    }

    try {
      this.logger.log(`Invoking LLM provider "${config.llm_provider}" to rank ${candidates.length} candidates...`);
      const responseText = await provider.generateText(prompt);
      const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsedCandidates = JSON.parse(cleanJson);
      return parsedCandidates.map((candidateResult: any) => {
        const candidate = candidates.find((cand) => cand.id === candidateResult.employee_id);
        return {
          ...candidateResult,
          availableCapacity: candidate ? candidate.availableCapacity : (candidateResult.availableCapacity ?? APP_CONFIG.DEFAULT_CAPACITY_FALLBACK),
        };
      });
    } catch (error) {
      this.logger.warn(`LLM provider "${config.llm_provider}" call failed, falling back to mock matcher:`, error);
      return this.aiMockService.runMockSkillMatch(requirement_description, candidates);
    }
  }

  /**
   * Gathers diagnostic statistics of a project and writes a risk summary report using LLM.
   */
  async getProjectRiskSummary(project_id: number): Promise<{ riskSummary: string }> {
    this.logger.log(`Generating AI Project Risk Summary for project ID: ${project_id}`);
    const project = await this.projectRepository.findOne({
      where: { id: project_id },
      relations: {
        manager: true,
        milestones: true,
        allocations: {
          user: true,
        },
      },
    });

    if (!project) {
      throw new NotFoundException(SYSTEM_MESSAGES.ERROR.PROJECT_NOT_FOUND.replace('{id}', String(project_id)));
    }

    const computedHealth = await this.projectService.computeProjectHealth(project);
    const config = await this.systemConfigService.getConfig();

    const milestonesJson = JSON.stringify(project.milestones, null, APP_CONFIG.JSON_INDENTATION_SPACES);
    const allocationsJson = JSON.stringify(
      project.allocations.map((allocation) => ({
        employee_name: allocation.user?.full_name || allocation.user?.username || 'N/A',
        utilisation: Number(allocation.utilization_pct),
      })),
      null,
      APP_CONFIG.JSON_INDENTATION_SPACES
    );
    const milestoneWarningsText = JSON.stringify(computedHealth.milestoneWarnings, null, APP_CONFIG.JSON_INDENTATION_SPACES);
    const timesheetWarningsText = JSON.stringify(computedHealth.timesheetWarnings, null, APP_CONFIG.JSON_INDENTATION_SPACES);

    const prompt = PROMPTS.PROJECT_RISK_TEMPLATE(
      project.name,
      project.status,
      project.manager?.username || 'Unassigned',
      computedHealth.health_status,
      milestonesJson,
      allocationsJson,
      milestoneWarningsText,
      timesheetWarningsText
    );

    const provider = LlmProviderFactory.create(config);
    if (!provider) {
      this.logger.log(`LLM provider "${config.llm_provider}" is not configured properly. Falling back to mock risk summary.`);
      return { riskSummary: this.aiMockService.runMockRiskSummary(project, computedHealth) };
    }

    try {
      this.logger.log(`Invoking LLM provider "${config.llm_provider}" to write risk audit for "${project.name}"...`);
      const responseText = await provider.generateText(prompt);
      return { riskSummary: responseText.trim() };
    } catch (error) {
      this.logger.warn(`LLM provider "${config.llm_provider}" call failed, falling back to mock risk summary:`, error);
      return { riskSummary: this.aiMockService.runMockRiskSummary(project, computedHealth) };
    }
  }
}