import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BedStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class BedsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll(departmentId?: string, status?: BedStatus) {
    return this.prisma.bed.findMany({
      where: {
        status: status || undefined,
        ward: departmentId ? { departmentId } : undefined,
      },
      include: {
        ward: { include: { department: { select: { id: true, code: true, name: true } } } },
        admissions: {
          where: { status: 'ACTIVE' },
          include: { patient: { select: { id: true, mrn: true, firstName: true, lastName: true } } },
        },
      },
      orderBy: { bedCode: 'asc' },
    });
  }

  async updateStatus(id: string, status: BedStatus, actor: AuthUser) {
    const bed = await this.prisma.bed.findUnique({
      where: { id },
      include: { admissions: { where: { status: 'ACTIVE' } } },
    });
    if (!bed) {
      throw new NotFoundException('Bed not found');
    }
    if (bed.admissions.length > 0 && status !== BedStatus.OCCUPIED) {
      throw new BadRequestException('Cannot change bed status while occupied by an active admission');
    }
    if (status === BedStatus.OCCUPIED && bed.admissions.length === 0) {
      throw new BadRequestException('Use the admission workflow to occupy an available bed');
    }
    const updated = await this.prisma.bed.update({ where: { id }, data: { status } });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'BED_STATUS_CHANGED',
      resourceType: 'BED',
      resourceId: id,
      summary: `Bed ${bed.bedCode} transitioned from ${bed.status} to ${status}`,
    });
    return updated;
  }
}
