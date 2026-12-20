import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdmissionStatus, UserRole } from '@prisma/client';
import { AdmissionsService } from './admissions.service';
import { CreateAdmissionDto, TransferBedDto } from './dto/admission.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('admissions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admissions')
export class AdmissionsController {
  constructor(private readonly service: AdmissionsService) {}

  @Get()
  findAll(@Query('status') status?: AdmissionStatus) {
    return this.service.findAll(status);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.NURSE, UserRole.OPS_COORDINATOR)
  admit(@Body() dto: CreateAdmissionDto, @CurrentUser() actor: AuthUser) {
    return this.service.admit(dto, actor);
  }

  @Patch(':id/transfer')
  @Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.NURSE, UserRole.OPS_COORDINATOR)
  transfer(@Param('id') id: string, @Body() dto: TransferBedDto, @CurrentUser() actor: AuthUser) {
    return this.service.transferBed(id, dto.targetBedId, actor);
  }

  @Post(':id/discharge')
  @Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.NURSE)
  discharge(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.service.discharge(id, actor);
  }
}
