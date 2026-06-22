import { Injectable } from '@nestjs/common';
import { Project } from '@modules/project/entities/project.entity';
import { PROJECT_HEALTH } from '@common/constants/statuses';

const PROFICIENCY_LEVELS = {
  ADVANCED: 'Advanced',
  INTERMEDIATE: 'Intermediate',
} as const;

const PROFICIENCY_SCORES = {
  ADVANCED: 3,
  INTERMEDIATE: 2,
  BASIC: 1,
} as const;

const MOCK_SCORE_FORMULA = {
  MAX_SCORE: 0.95,
  MIN_SCORE: 0.1,
  SCORE_DECREMENT: 0.15,
} as const;

const DEFAULT_PROJECT_HEALTH = 'Green (ON_TRACK)';

@Injectable()
export class AiMockService {
  /**
   * Mock implementation of skill matching algorithm for local test/sandbox environments.
   */
  runMockSkillMatch(requirementDescription: string, candidates: any[]): any[] {
    const candidateMatches = candidates.map((candidate) => {
      let matchCount = 0;
      const matchedSkills: string[] = [];

      for (const skill of candidate.skills) {
        const skillName = skill.name.toLowerCase();
        if (requirementDescription.toLowerCase().includes(skillName)) {
          matchCount++;
          matchedSkills.push(skill.name);
        }
      }

      let proficiencyRatingScore = 0;
      for (const skill of candidate.skills) {
        if (matchedSkills.includes(skill.name)) {
          if (skill.proficiency === PROFICIENCY_LEVELS.ADVANCED) {
            proficiencyRatingScore += PROFICIENCY_SCORES.ADVANCED;
          } else if (skill.proficiency === PROFICIENCY_LEVELS.INTERMEDIATE) {
            proficiencyRatingScore += PROFICIENCY_SCORES.INTERMEDIATE;
          } else {
            proficiencyRatingScore += PROFICIENCY_SCORES.BASIC;
          }
        }
      }

      return {
        ...candidate,
        matchCount,
        proficiencyRatingScore,
        matchedSkills,
      };
    });

    candidateMatches.sort((candidateA, candidateB) => {
      if (candidateB.matchCount !== candidateA.matchCount) {
        return candidateB.matchCount - candidateA.matchCount;
      }
      if (candidateB.proficiencyRatingScore !== candidateA.proficiencyRatingScore) {
        return candidateB.proficiencyRatingScore - candidateA.proficiencyRatingScore;
      }
      return candidateB.availableCapacity - candidateA.availableCapacity;
    });

    return candidateMatches.map((matchItem, matchIndex) => {
      const matchReasoningText =
        matchItem.matchedSkills.length > 0
          ? `matches key requirement skills: ${matchItem.matchedSkills.join(', ')}`
          : 'has adjacent skills matching general engineering requirements';
      const capacityReasoningText = `Currently has ${matchItem.availableCapacity}% free weekly allocation capacity.`;
      
      const matchedScoreValue = Math.max(
        MOCK_SCORE_FORMULA.MIN_SCORE,
        MOCK_SCORE_FORMULA.MAX_SCORE - matchIndex * MOCK_SCORE_FORMULA.SCORE_DECREMENT
      );

      return {
        employee_id: matchItem.id,
        full_name: matchItem.full_name,
        designation: matchItem.designation,
        match_score: matchedScoreValue,
        ai_reasoning: `Ranked #${matchIndex + 1} (${matchItem.designation} in ${matchItem.department}). Profile ${matchReasoningText}. ${capacityReasoningText} [Sandbox Mock Mode]`,
        matched_skills: matchItem.matchedSkills,
        availableCapacity: matchItem.availableCapacity,
      };
    });
  }

  /**
   * Mock implementation of risk diagnostic summaries for local test/sandbox environments.
   */
  runMockRiskSummary(project: Project, health: any): string {
    const overdueMilestonesCount = health.milestoneWarnings.length;
    const timesheetWarningsCount = health.timesheetWarnings.length;
    const currentHealth = health.health_status || DEFAULT_PROJECT_HEALTH;

    let riskSummaryParagraph = `Auditor Diagnostic Risk Assessment: Project "${project.name}" is currently scored as ${currentHealth} health. `;

    if (currentHealth === PROJECT_HEALTH.AT_RISK) {
      riskSummaryParagraph += `The project is at critical risk due to ${overdueMilestonesCount} overdue milestone(s), which requires immediate managerial attention to reset due dates and recover progress. `;
    } else if (currentHealth === PROJECT_HEALTH.ATTENTION) {
      riskSummaryParagraph += `The project requires attention due to ${timesheetWarningsCount} active allocation timesheet warnings, indicating that some team members are logging fewer hours than expected. `;
    } else {
      riskSummaryParagraph += `All deliverables are currently on track, and team members are logging hours in alignment with their expected utilization parameters. `;
    }

    const allocationsSummaryString = project.allocations.length > 0
      ? `Allocated resources: ${project.allocations.map((allocation) => `${allocation.user?.full_name || allocation.user?.username || 'N/A'} (${allocation.utilization_pct}%)`).join(', ')}.`
      : 'No resources currently allocated.';

    riskSummaryParagraph += `Active status: ${project.status}. ${allocationsSummaryString} [Sandbox Mock Mode]`;
    return riskSummaryParagraph;
  }
}
