import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  ValidationPipe,
} from '@nestjs/common';
import { SystemConfigService } from './system-config.service';
import { UpdateSystemConfigDto } from './dto/update-system-config.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';

@ApiTags('System Configuration')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class SystemConfigController {
  constructor(private readonly configService: SystemConfigService) {}

  @Get('api/config')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get System Configurations',
    description: 'Retrieves all system configuration parameters. Accessible only to ADMIN.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuration retrieved successfully.',
  })
  async getConfig() {
    return this.configService.getConfig();
  }

  @Put('api/config')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update System Configurations',
    description: 'Updates specific system configuration parameters. Accessible only to ADMIN.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuration updated successfully.',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation failed.',
  })
  async updateConfig(
    @Body(new ValidationPipe({ whitelist: true })) dto: UpdateSystemConfigDto,
  ) {
    return this.configService.updateConfig(dto);
  }
}
