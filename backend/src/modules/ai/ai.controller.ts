import {
  Param,
  Body,
  HttpStatus,
  ValidationPipe,
  ParseIntPipe,
} from '@nestjs/common';
import { AiService } from './ai.service';
import { SkillMatchDto } from './dto/skill-match.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrmController } from '../../common/decorators/controller.decorator';
import { PrmEndpoint } from '../../common/decorators/endpoint.decorator';
import { API_ROUTES } from '../../common/constants/routes';

/**
 * Controller exposing AI-powered diagnostic and matcher endpoints.
 */
@PrmController(API_ROUTES.TAGS.AI, API_ROUTES.PREFIX)
export class AiController {
  constructor(private readonly aiService: AiService) { }

  /**
   * Endpoint ranking employees matching a job requirement based on skills and capacity using LLM.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'POST',
    path: 'ai/skill-match',
    summary: 'AI-Powered Skill Matcher',
    description: 'Filters active employees based on capacity and ranks them against a requirement description using Gemini.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Ranked list of matching employees.' },
      { status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' },
    ],
  })
  async skillMatch(
    @Body(new ValidationPipe({ whitelist: true })) skillMatchDto: SkillMatchDto,
  ) {
    return this.aiService.skillMatch(skillMatchDto);
  }

  /**
   * Endpoint generating project risk assessment summary using LLM.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'GET',
    path: 'projects/:id/risk-summary',
    summary: 'AI-Generated Project Risk Summary',
    description: 'Generates a comprehensive diagnostic project risk summary utilizing project milestones, allocations, and timesheet log warnings.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Project risk diagnostic assessment generated successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'Project not found.' },
    ],
  })
  async getProjectRiskSummary(@Param('id', ParseIntPipe) id: number) {
    return this.aiService.getProjectRiskSummary(id);
  }
}