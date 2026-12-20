import { Injectable } from '@nestjs/common';
import { AdmissionStatus, BedStatus, BillingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary() {
    const now = new Date();
    const [
      totalPatients,
      activeAdmissions,
      beds,
      departments,
      upcomingAppointments,
      activeShifts,
      pendingHandoffs,
      recentAuditLogs,
    ] = await Promise.all([
      this.prisma.patient.count(),
      this.prisma.admission.findMany({
        where: { status: AdmissionStatus.ACTIVE },
        select: { acuity: true, departmentId: true },
      }),
      this.prisma.bed.findMany({
        include: { ward: { include: { department: { select: { id: true, code: true, name: true } } } } },
      }),
      this.prisma.department.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.appointment.count({
        where: { status: { in: ['SCHEDULED', 'CHECKED_IN', 'IN_CONSULTATION'] } },
      }),
      this.prisma.staffShift.count({
        where: { shiftStart: { lte: now }, shiftEnd: { gte: now } },
      }),
      this.prisma.billingHandoff.findMany({
        where: { status: { in: [BillingStatus.DRAFT, BillingStatus.QUEUED, BillingStatus.HANDED_OFF] } },
        select: { status: true, totalCents: true },
      }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);

    const occupiedBeds = beds.filter((b) => b.status === BedStatus.OCCUPIED).length;
    const availableBeds = beds.filter((b) => b.status === BedStatus.AVAILABLE).length;
    const cleaningBeds = beds.filter((b) => b.status === BedStatus.CLEANING).length;

    const departmentOccupancy = departments.map((dept) => {
      const deptBeds = beds.filter((b) => b.ward.departmentId === dept.id);
      const deptOccupied = deptBeds.filter((b) => b.status === BedStatus.OCCUPIED).length;
      return {
        departmentId: dept.id,
        code: dept.code,
        name: dept.name,
        totalBeds: deptBeds.length,
        occupiedBeds: deptOccupied,
        availableBeds: deptBeds.filter((b) => b.status === BedStatus.AVAILABLE).length,
        occupancyPct: deptBeds.length > 0 ? Math.round((deptOccupied / deptBeds.length) * 100) : 0,
      };
    });

    const acuityBreakdown = {
      CRITICAL: activeAdmissions.filter((a) => a.acuity === 'CRITICAL').length,
      HIGH: activeAdmissions.filter((a) => a.acuity === 'HIGH').length,
      MEDIUM: activeAdmissions.filter((a) => a.acuity === 'MEDIUM').length,
      LOW: activeAdmissions.filter((a) => a.acuity === 'LOW').length,
    };

    return {
      kpis: {
        totalPatients,
        activeAdmissions: activeAdmissions.length,
        totalBeds: beds.length,
        occupiedBeds,
        availableBeds,
        cleaningBeds,
        occupancyRatePct: beds.length > 0 ? Math.round((occupiedBeds / beds.length) * 100) : 0,
        upcomingAppointments,
        onDutyStaff: activeShifts,
        pendingBillingCount: pendingHandoffs.length,
        pendingBillingCents: pendingHandoffs.reduce((acc, h) => acc + h.totalCents, 0),
      },
      acuityBreakdown,
      departmentOccupancy,
      recentAuditLogs,
    };
  }
}
