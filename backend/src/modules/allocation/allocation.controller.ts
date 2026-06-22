import {
  Param,
  Body,
  HttpStatus,
  ValidationPipe,
  ParseIntPipe,
} from '@nestjs/common';
import { AllocationService } from './allocation.service';
import { CreateAllocationDto } from './dto/create-allocation.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrmController } from '../../common/decorators/controller.decorator';
import { PrmEndpoint } from '../../common/decorators/endpoint.decorator';
import { API_ROUTES } from '../../common/constants/routes';

/**
 * Controller handling project allocations and corporate manager stats.
 */
@PrmController(API_ROUTES.TAGS.ALLOCATIONS, API_ROUTES.PREFIX)
export class AllocationController {
  constructor(private readonly allocationService: AllocationService) {}

  /**
   * Endpoint to allocate resources to a project.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'POST',
    path: API_ROUTES.ALLOCATIONS.BASE,
    summary: 'Allocate Resource to Project',
    description: 'Allows a Manager or Admin to allocate an Employee to a Project. Capacity limits (<=100%) and ON_HOLD statuses are verified.',
    statusCode: HttpStatus.CREATED,
    responses: [
      { status: HttpStatus.CREATED, description: 'Resource allocated successfully.' },
      { status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' },
      { status: HttpStatus.NOT_FOUND, description: 'Employee or Project not found.' },
    ],
  })
  async create(@Body(new ValidationPipe({ whitelist: true })) createAllocationDto: CreateAllocationDto) {
    return this.allocationService.create(createAllocationDto);
  }

  /**
   * Endpoint to end project allocations as of today.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'PUT',
    path: 'allocations/' + API_ROUTES.ALLOCATIONS.DETAIL + '/end',
    summary: 'Terminate Resource Allocation',
    description: 'Prematurely ends a project allocation by updating the to_date to today.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Allocation terminated successfully.' },
      { status: HttpStatus.NOT_FOUND, description: 'Allocation ID not found.' },
    ],
  })
  async endAllocation(@Param('id', ParseIntPipe) id: number) {
    return this.allocationService.endAllocation(id);
  }

  /**
   * Endpoint to fetch the Manager Dashboard resource statistics.
   */
  @Roles('MANAGER', 'ADMIN')
  @PrmEndpoint({
    method: 'GET',
    path: 'manager/dashboard',
    summary: 'Get Manager Dashboard Statistics',
    description: 'Retrieves resource metrics: active staff counts, bench lists, active allocations, and average utilization.',
    statusCode: HttpStatus.OK,
    responses: [
      { status: HttpStatus.OK, description: 'Dashboard statistics retrieved successfully.' },
    ],
  })
  async getDashboard() {
    return this.allocationService.getDashboard();
  }
}
