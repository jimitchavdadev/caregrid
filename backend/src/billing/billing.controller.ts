import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BillingStatus, UserRole } from '@prisma/client';
import { BillingService } from './billing.service';
import { AddChargeItemDto } from './dto/billing.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('billing')
export class BillingController {
  constructor(private readonly service: BillingService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.BILLING, UserRole.OPS_COORDINATOR, UserRole.DOCTOR)
  findAll(@Query('status') status?: BillingStatus) {
    return this.service.findAll(status);
  }

  @Post(':id/charges')
  @Roles(UserRole.ADMIN, UserRole.BILLING, UserRole.DOCTOR, UserRole.OPS_COORDINATOR)
  addCharge(
    @Param('id') id: string,
    @Body() dto: AddChargeItemDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.service.addCharge(id, dto, actor);
  }

  @Post(':id/handoff')
  @Roles(UserRole.ADMIN, UserRole.BILLING, UserRole.OPS_COORDINATOR)
  submitHandoff(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.service.submitHandoff(id, actor);
  }

  @Post(':id/settle')
  @Roles(UserRole.ADMIN, UserRole.BILLING)
  settle(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.service.settle(id, actor);
  }
}
