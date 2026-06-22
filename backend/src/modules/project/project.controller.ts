import {
  Param,
  Body,
  HttpStatus,
  ValidationPipe,
  ParseIntPipe,
} from '@nestjs/common';
import { ProjectService } from './project.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PrmController } from '../../common/decorators/controller.decorator';
import { PrmEndpoint } from '../../common/decorators/endpoint.decorator';
import { API_ROUTES } from '../../common/constants/routes';
import { ROLES } from '../../common/constants/roles';

/**
 * Controller managing Project setup, details, managers, and associated milestones.
 */
@PrmController(API_ROUTES.TAGS.PROJECTS, API_ROUTES.PREFIX)
export class ProjectController {
  constructor(private readonly projectService: ProjectService) { }

  /**
   * Endpoint to create a new Project.
   */
  @Roles(ROLES.ADMIN)
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.PROJECTS.BASE,
    summary: 'Create Project',
    description: 'Allows an Admin to create a new Project. Start date must be before end date, and manager_id must represent a MANAGER or ADMIN user.',
    statusCode: HttpStatus.CREATED,
    responses: [
      { status: HttpStatus.CREATED, description: 'Project created successfully.' },
      { status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' },
      { status: HttpStatus.NOT_FOUND, description: 'Manager user ID not found.' },
    ],
  })
  async create(@Body(new ValidationPipe({ whitelist: true })) createProjectDto: CreateProjectDto) {
    return this.projectService.create(createProjectDto);
  }

  /**
   * Endpoint to update Project details.
   */
  @Roles(ROLES.ADMIN)
  @PrmEndpoint({
    method: 'PUT',
    path: 'projects/' + API_ROUTES.PROJECTS.DETAIL,
    summary: 'Update Project',
    description: 'Allows an Admin to update project details such as name, dates, status, or manager.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Project updated successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'Project or Manager user ID not found.' },
    ],
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ValidationPipe({ whitelist: true })) updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectService.updateProject(id, updateProjectDto);
  }

  /**
   * Endpoint to list all Projects.
   */
  @Roles(ROLES.ADMIN)
  @PrmEndpoint({
    method: 'GET',
    path: API_ROUTES.PROJECTS.BASE,
    summary: 'List All Projects (Admin)',
    description: 'Retrieves all projects along with their assigned managers and milestones.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Projects retrieved successfully.' },
    ],
  })
  async findAll() {
    return this.projectService.findAll();
  }

  /**
   * Endpoint to retrieve details of a specific Project.
   */
  @Roles(ROLES.ADMIN, ROLES.MANAGER)
  @PrmEndpoint({
    method: 'GET',
    path: 'projects/' + API_ROUTES.PROJECTS.DETAIL,
    summary: 'Get Detailed Project',
    description: 'Retrieves complete details of a specific project, including manager profile and milestones.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Project found.' },
      { status: HttpStatus.NOT_FOUND, description: 'Project not found.' },
      { status: HttpStatus.FORBIDDEN, description: 'Not authorized to view this project.' },
    ],
  })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.projectService.findOne(id, user);
  }
  /**
   * Endpoint to add a milestone to a Project.
   */
  @Roles(ROLES.ADMIN, ROLES.MANAGER)
  @PrmEndpoint({
    method: 'POST',
    path: 'projects/' + API_ROUTES.PROJECTS.MILESTONES,
    summary: 'Add Milestone to Project',
    description: 'Creates a new Milestone for the project. The due date must lie within project dates.',
    statusCode: HttpStatus.CREATED,
    responses: [
      { status: HttpStatus.CREATED, description: 'Milestone created successfully.' },
      { status: HttpStatus.BAD_REQUEST, description: 'Milestone due date is out of project boundaries.' },
      { status: HttpStatus.NOT_FOUND, description: 'Project not found.' },
    ],
  })
  async addMilestone(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ValidationPipe({ whitelist: true })) createMilestoneDto: CreateMilestoneDto,
  ) {
    return this.projectService.addMilestone(id, createMilestoneDto);
  }

  /**
   * Endpoint to update a project milestone.
   */
  @Roles(ROLES.ADMIN, ROLES.MANAGER)
  @PrmEndpoint({
    method: 'PUT',
    path: 'projects/' + API_ROUTES.PROJECTS.MILESTONES_DETAIL,
    summary: 'Update Milestone Details',
    description: 'Updates properties of a specific milestone.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Milestone updated successfully.' },
      { status: HttpStatus.BAD_REQUEST, description: 'Milestone due date is out of project boundaries.' },
      { status: HttpStatus.NOT_FOUND, description: 'Project or milestone not found.' },
    ],
  })
  async updateMilestone(
    @Param('id', ParseIntPipe) id: number,
    @Param('mId', ParseIntPipe) mId: number,
    @Body(new ValidationPipe({ whitelist: true })) updateMilestoneDto: UpdateMilestoneDto,
  ) {
    return this.projectService.updateMilestone(id, mId, updateMilestoneDto);
  }

  /**
   * Endpoint for managers to fetch their projects with health indexes.
   */
  @Roles(ROLES.MANAGER, ROLES.ADMIN)
  @PrmEndpoint({
    method: 'GET',
    path: 'manager/projects',
    summary: 'Get Manager Projects with Health Scores',
    description: 'Allows a Manager or Admin to view their assigned projects accompanied by calculated health statuses.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Manager projects and health list retrieved successfully.' },
    ],
  })
  async getManagerProjects(@CurrentUser() user: any) {
    return this.projectService.getManagerProjects(user.id, user.role);
  }
}