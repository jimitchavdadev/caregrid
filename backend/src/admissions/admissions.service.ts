import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AdmissionStatus, BedStatus, BillingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateAdmissionDto } from './dto/admission.dto';

@Injectable()
export class AdmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll(status?: AdmissionStatus) {
    return this.prisma.admission.findMany({
      where: status ? { status } : undefined,
      include: {
        patient: true,
        department: true,
        bed: { include: { ward: true } },
        attending: true,
        billingHandoff: { select: { id: true, status: true, totalCents: true, handoffRef: true } },
      },
      orderBy: { admittedAt: 'desc' },
    });
  }

  async admit(dto: CreateAdmissionDto, actor: AuthUser) {
    const admission = await this.prisma.$transaction(async (tx) => {
      const [patient, department, attending] = await Promise.all([
        tx.patient.findUnique({ where: { id: dto.patientId }, select: { id: true } }),
        tx.department.findUnique({ where: { id: dto.departmentId }, select: { id: true } }),
        tx.staffMember.findUnique({ where: { id: dto.attendingId }, select: { id: true } }),
      ]);
      if (!patient) throw new NotFoundException('Patient not found');
      if (!department) throw new NotFoundException('Department not found');
      if (!attending) throw new NotFoundException('Attending clinician not found');

      const existingActive = await tx.admission.findFirst({
        where: { patientId: dto.patientId, status: AdmissionStatus.ACTIVE },
      });
      if (existingActive) {
        throw new ConflictException('Patient already has an active inpatient admission');
      }
      const bed = await tx.bed.findUnique({ where: { id: dto.bedId }, include: { ward: true } });
      if (!bed) throw new NotFoundException('Target bed not found');
      if (bed.status !== BedStatus.AVAILABLE) {
        throw new ConflictException(`Bed ${bed.bedCode} is currently ${bed.status}`);
      }
      const updated = await tx.bed.updateMany({
        where: { id: dto.bedId, status: BedStatus.AVAILABLE },
        data: { status: BedStatus.OCCUPIED },
      });
      if (updated.count === 0) {
        throw new ConflictException('Bed allocation conflicted with another concurrent admission');
      }
      const code = `ADM-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const created = await tx.admission.create({
        data: {
          admissionCode: code,
          patientId: dto.patientId,
          departmentId: dto.departmentId,
          bedId: dto.bedId,
          attendingId: dto.attendingId,
          acuity: dto.acuity,
          chiefComplaint: dto.chiefComplaint.trim(),
        },
        include: { patient: true, department: true, bed: true, attending: true },
      });
      await tx.billingHandoff.create({
        data: {
          admissionId: created.id,
          status: BillingStatus.DRAFT,
          totalCents: 35000,
          items: {
            create: [{ code: 'ADM-BASE', description: 'Inpatient Admission & Bed Allocation', quantity: 1, unitCents: 35000 }],
          },
        },
      });
      return created;
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PATIENT_ADMITTED',
      resourceType: 'ADMISSION',
      resourceId: admission.id,
      summary: `Admitted ${admission.patient.mrn} to bed ${admission.bed.bedCode} (${admission.acuity})`,
    });
    return admission;
  }

  async transferBed(id: string, targetBedId: string, actor: AuthUser) {
    const result = await this.prisma.$transaction(async (tx) => {
      const adm = await tx.admission.findUnique({ where: { id }, include: { bed: true } });
      if (!adm) throw new NotFoundException('Admission not found');
      if (adm.status !== AdmissionStatus.ACTIVE) throw new BadRequestException('Only active admissions can transfer beds');
      if (adm.bedId === targetBedId) throw new BadRequestException('Target bed matches current bed');

      const claimed = await tx.bed.updateMany({
        where: { id: targetBedId, status: BedStatus.AVAILABLE },
        data: { status: BedStatus.OCCUPIED },
      });
      if (claimed.count === 0) throw new ConflictException('Target bed is not available');

      await tx.bed.update({ where: { id: adm.bedId }, data: { status: BedStatus.CLEANING } });
      const targetBed = await tx.bed.findUniqueOrThrow({ where: { id: targetBedId }, include: { ward: true } });
      return tx.admission.update({
        where: { id },
        data: { bedId: targetBedId, departmentId: targetBed.ward.departmentId },
        include: { patient: true, department: true, bed: true, attending: true },
      });
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'BED_TRANSFERRED',
      resourceType: 'ADMISSION',
      resourceId: id,
      summary: `Transferred ${result.admissionCode} to bed ${result.bed.bedCode}`,
    });
    return result;
  }

  async discharge(id: string, actor: AuthUser) {
    const result = await this.prisma.$transaction(async (tx) => {
      const adm = await tx.admission.findUnique({ where: { id }, include: { bed: true } });
      if (!adm) throw new NotFoundException('Admission not found');
      if (adm.status !== AdmissionStatus.ACTIVE) throw new BadRequestException('Admission is already closed');

      await tx.bed.update({ where: { id: adm.bedId }, data: { status: BedStatus.CLEANING } });
      return tx.admission.update({
        where: { id },
        data: { status: AdmissionStatus.DISCHARGED, dischargedAt: new Date() },
        include: { patient: true, department: true, bed: true, attending: true, billingHandoff: true },
      });
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PATIENT_DISCHARGED',
      resourceType: 'ADMISSION',
      resourceId: id,
      summary: `Discharged ${result.admissionCode}; bed ${result.bed.bedCode} set to CLEANING`,
    });
    return result;
  }
}
