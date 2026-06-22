import { HttpStatus } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrmController } from 'src/common/decorators/controller.decorator';
import { API_ROUTES } from 'src/common/constants/routes';
import { PrmEndpoint } from 'src/common/decorators/endpoint.decorator';
import { ROLES } from 'src/common/constants/roles';

@PrmController(API_ROUTES.TAGS.DASHBOARD, `${API_ROUTES.PREFIX}/${API_ROUTES.DASHBOARD.BASE}`)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) { }

  @Roles(ROLES.ADMIN)
  @PrmEndpoint({
    method: 'GET',
    path: 'admin',
    summary: 'Admin Dashboard Data',
    description: 'Retrieves admin dashboard data.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Admin dashboard data retrieved successfully.' },
      { status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' },
      { status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal server error' },
    ],
  })
  async getAdminDashboard() {
    return this.dashboardService.getAdminDashboard();
  }

  @Roles(ROLES.MANAGER)
  @PrmEndpoint({
    method: 'GET',
    path: 'manager',
    summary: 'Manager Dashboard Data',
    description: 'Retrieves manager dashboard data.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Manager dashboard data retrieved successfully.' },
      { status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' },
      { status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal server error' },
    ],
  })
  async getManagerDashboard() {
    return this.dashboardService.getManagerDashboard();
  }
}