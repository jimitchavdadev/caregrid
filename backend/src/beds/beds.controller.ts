import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BedStatus, UserRole } from '@prisma/client';
import { BedsService } from './beds.service';
import { UpdateBedStatusDto } from './dto/bed.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('beds')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('beds')
export class BedsController {
  constructor(private readonly service: BedsService) {}

  @Get()
  findAll(@Query('departmentId') departmentId?: string, @Query('status') status?: BedStatus) {
    return this.service.findAll(departmentId, status);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.NURSE, UserRole.OPS_COORDINATOR)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBedStatusDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.service.updateStatus(id, dto.status, actor);
  }
}
