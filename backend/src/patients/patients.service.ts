import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreatePatientDto, UpdatePatientDto } from './dto/patient.dto';

@Injectable()
export class PatientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll(search?: string) {
    const q = search?.trim();
    return this.prisma.patient.findMany({
      where: q
        ? {
            OR: [
              { mrn: { contains: q, mode: 'insensitive' } },
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        admissions: { where: { status: 'ACTIVE' }, select: { id: true, admissionCode: true, acuity: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        admissions: { include: { department: true, bed: true, attending: true }, orderBy: { admittedAt: 'desc' } },
        appointments: { include: { department: true, doctor: true }, orderBy: { scheduledStart: 'desc' } },
      },
    });
    if (!patient) {
      throw new NotFoundException('Patient record not found');
    }
    return patient;
  }

  async create(dto: CreatePatientDto, actor: AuthUser) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const mrn = `MRN-${new Date().getFullYear()}-${suffix}-${Date.now().toString().slice(-3)}`;
    const patient = await this.prisma.patient.create({
      data: {
        mrn,
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        dateOfBirth: new Date(dto.dateOfBirth),
        gender: dto.gender,
        phone: dto.phone.trim(),
        allergies: dto.allergies?.trim() || 'None reported',
        emergencyContact: dto.emergencyContact.trim(),
      },
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PATIENT_REGISTERED',
      resourceType: 'PATIENT',
      resourceId: patient.id,
      summary: `Registered patient ${patient.firstName} ${patient.lastName} (${patient.mrn})`,
    });
    return patient;
  }

  async update(id: string, dto: UpdatePatientDto, actor: AuthUser) {
    await this.findOne(id);
    const updated = await this.prisma.patient.update({ where: { id }, data: dto });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PATIENT_UPDATED',
      resourceType: 'PATIENT',
      resourceId: id,
      summary: `Updated patient contact/allergy profile (${updated.mrn})`,
    });
    return updated;
  }
}
