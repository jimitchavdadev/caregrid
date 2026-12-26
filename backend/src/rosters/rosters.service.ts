import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateShiftDto } from './dto/roster.dto';

@Injectable()
export class RostersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll(departmentId?: string) {
    return this.prisma.staffShift.findMany({
      where: departmentId ? { departmentId } : undefined,
      include: { staff: true, department: true },
      orderBy: { shiftStart: 'asc' },
    });
  }

  async create(dto: CreateShiftDto, actor: AuthUser) {
    const start = new Date(dto.shiftStart);
    const end = new Date(dto.shiftEnd);
    if (end <= start) {
      throw new BadRequestException('Shift end time must be after shift start time');
    }
    const [staff, department] = await Promise.all([
      this.prisma.staffMember.findUnique({ where: { id: dto.staffId }, select: { id: true } }),
      this.prisma.department.findUnique({ where: { id: dto.departmentId }, select: { id: true } }),
    ]);
    if (!staff) throw new NotFoundException('Staff member not found');
    if (!department) throw new NotFoundException('Department not found');
    const overlap = await this.prisma.staffShift.findFirst({
      where: {
        staffId: dto.staffId,
        shiftStart: { lt: end },
        shiftEnd: { gt: start },
      },
    });
    if (overlap) {
      throw new ConflictException('Staff member already has an overlapping shift assigned');
    }
    const created = await this.prisma.staffShift.create({
      data: {
        staffId: dto.staffId,
        departmentId: dto.departmentId,
        shiftType: dto.shiftType,
        shiftStart: start,
        shiftEnd: end,
        notes: dto.notes?.trim() || null,
      },
      include: { staff: true, department: true },
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'ROSTER_SHIFT_CREATED',
      resourceType: 'STAFF_SHIFT',
      resourceId: created.id,
      summary: `Assigned ${created.staff.fullName} to ${created.shiftType} shift in ${created.department.code}`,
    });
    return created;
  }

  async remove(id: string, actor: AuthUser) {
    const shift = await this.prisma.staffShift.findUnique({ where: { id }, include: { staff: true } });
    if (!shift) throw new NotFoundException('Shift not found');
    await this.prisma.staffShift.delete({ where: { id } });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'ROSTER_SHIFT_DELETED',
      resourceType: 'STAFF_SHIFT',
      resourceId: id,
      summary: `Removed shift for ${shift.staff.fullName}`,
    });
    return { deleted: true };
  }
}
