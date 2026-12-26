import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateAppointmentDto } from './dto/appointment.dto';

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll(departmentId?: string, status?: AppointmentStatus) {
    return this.prisma.appointment.findMany({
      where: {
        departmentId: departmentId || undefined,
        status: status || undefined,
      },
      include: { patient: true, doctor: true, department: true },
      orderBy: { scheduledStart: 'asc' },
    });
  }

  async create(dto: CreateAppointmentDto, actor: AuthUser) {
    const start = new Date(dto.scheduledStart);
    const end = new Date(dto.scheduledEnd);
    if (end <= start) {
      throw new BadRequestException('Appointment end time must be after start time');
    }

    const [patient, doctor, department] = await Promise.all([
      this.prisma.patient.findUnique({ where: { id: dto.patientId }, select: { id: true } }),
      this.prisma.staffMember.findUnique({ where: { id: dto.doctorId }, select: { id: true } }),
      this.prisma.department.findUnique({ where: { id: dto.departmentId }, select: { id: true } }),
    ]);
    if (!patient) throw new NotFoundException('Patient not found');
    if (!doctor) throw new NotFoundException('Doctor not found');
    if (!department) throw new NotFoundException('Department not found');

    const overlap = await this.prisma.appointment.findFirst({
      where: {
        doctorId: dto.doctorId,
        status: { not: AppointmentStatus.CANCELLED },
        scheduledStart: { lt: end },
        scheduledEnd: { gt: start },
      },
    });
    if (overlap) {
      throw new ConflictException('Attending doctor already has an overlapping appointment in this window');
    }

    const created = await this.prisma.appointment.create({
      data: {
        patientId: dto.patientId,
        doctorId: dto.doctorId,
        departmentId: dto.departmentId,
        scheduledStart: start,
        scheduledEnd: end,
        reason: dto.reason.trim(),
      },
      include: { patient: true, doctor: true, department: true },
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'APPOINTMENT_SCHEDULED',
      resourceType: 'APPOINTMENT',
      resourceId: created.id,
      summary: `Scheduled ${created.patient.mrn} with ${created.doctor.fullName}`,
    });
    return created;
  }

  async updateStatus(id: string, status: AppointmentStatus, actor: AuthUser) {
    const appt = await this.prisma.appointment.findUnique({ where: { id } });
    if (!appt) throw new NotFoundException('Appointment not found');

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: { status },
      include: { patient: true, doctor: true, department: true },
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'APPOINTMENT_STATUS_UPDATED',
      resourceType: 'APPOINTMENT',
      resourceId: id,
      summary: `Appointment ${id} changed from ${appt.status} to ${status}`,
    });
    return updated;
  }
}
