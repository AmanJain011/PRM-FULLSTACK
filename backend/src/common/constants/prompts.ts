/**
 * Centralized LLM prompt templates for the AI module.
 * Helps cleanly separate prompting details from execution logic.
 */
export const PROMPTS = {
  SKILL_MATCH_TEMPLATE: (
    requirementDescription: string,
    capacityDetails: string,
    candidatesJson: string,
  ): string => `You are a Resource Staffing AI Matcher. Your task is to rank the candidate profiles against a specific resource requirement.

Resource Requirement Description:
"${requirementDescription}"
${capacityDetails}

Candidate Profiles (filtered to only those with sufficient capacity):
${candidatesJson}

Instructions:
1. Compare candidate skills and descriptions against the Requirement Description.
2. Provide a professional 1-2 sentence ai_reasoning for why each candidate is placed in their rank (highlight matching skills, proficiency, and capacity).
3. Provide a match_score between 0 and 1 (e.g. 0.95 for excellent match).
4. Extract the relevant matched_skills as an array of strings.
5. You must output the result strictly as a JSON array matching the following schema. Return ONLY valid JSON, do not include any markdown, backticks, or comments:
[
  {
    "employee_id": number,
    "full_name": string,
    "designation": string,
    "match_score": number,
    "ai_reasoning": string,
    "matched_skills": string[],
    "availableCapacity": number
  }
]`,

  PROJECT_RISK_TEMPLATE: (
    projectName: string,
    status: string,
    managerName: string,
    healthStatus: string,
    milestonesJson: string,
    allocationsJson: string,
    milestoneWarnings: string,
    timesheetWarnings: string,
  ): string => `You are a Senior Project Manager and Risk Auditor. Write a friendly, concise, professional paragraph (3-5 sentences) summarizing the risk status of the following project. Do not use any markdown formatting, headers, or bullet points, just return a single clean paragraph.

Project Name: "${projectName}"
Current Status: "${status}"
Assigned Manager: "${managerName}"
Health Score: "${healthStatus}"

Milestones:
${milestonesJson}

Allocations Active:
${allocationsJson}

Warning Flags Identified:
- Overdue Milestones: ${milestoneWarnings}
- Weekly Logging Audits: ${timesheetWarnings}`,
} as const;
