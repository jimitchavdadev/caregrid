import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { RostersService } from './rosters.service';
import { CreateShiftDto } from './dto/roster.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('rosters')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rosters')
export class RostersController {
  constructor(private readonly service: RostersService) {}

  @Get()
  findAll(@Query('departmentId') departmentId?: string) {
    return this.service.findAll(departmentId);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OPS_COORDINATOR)
  create(@Body() dto: CreateShiftDto, @CurrentUser() actor: AuthUser) {
    return this.service.create(dto, actor);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.OPS_COORDINATOR)
  remove(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.service.remove(id, actor);
  }
}
