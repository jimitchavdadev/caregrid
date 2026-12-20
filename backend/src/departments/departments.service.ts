import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { wards: true, staff: true, admissions: { where: { status: 'ACTIVE' } } } },
      },
    });
  }

  findStaff(departmentId?: string) {
    return this.prisma.staffMember.findMany({
      where: departmentId ? { departmentId } : undefined,
      include: { department: { select: { id: true, code: true, name: true } } },
      orderBy: { fullName: 'asc' },
    });
  }
}
