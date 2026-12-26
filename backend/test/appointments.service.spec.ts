import { BadRequestException, ConflictException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AppointmentsService } from '../src/appointments/appointments.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuditService } from '../src/audit/audit.service';

describe('AppointmentsService', () => {
  const actor = { id: 'u1', email: 'ops@caregrid.local', fullName: 'Ops', role: UserRole.OPS_COORDINATOR };
  const auditMock = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

  it('rejects appointments whose end time is not after start time', async () => {
    const prismaMock = { appointment: { findFirst: jest.fn() } } as unknown as PrismaService;
    const service = new AppointmentsService(prismaMock, auditMock);
    await expect(
      service.create(
        {
          patientId: 'p1',
          doctorId: 'd1',
          departmentId: 'dep1',
          scheduledStart: '2026-12-21T10:00:00Z',
          scheduledEnd: '2026-12-21T09:30:00Z',
          reason: 'Checkup',
        },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects overlapping doctor appointments with ConflictException', async () => {
    const prismaMock = {
      patient: { findUnique: jest.fn().mockResolvedValue({ id: 'p1' }) },
      staffMember: { findUnique: jest.fn().mockResolvedValue({ id: 'd1' }) },
      department: { findUnique: jest.fn().mockResolvedValue({ id: 'dep1' }) },
      appointment: {
        findFirst: jest.fn().mockResolvedValue({ id: 'existing-appt' }),
      },
    } as unknown as PrismaService;
    const service = new AppointmentsService(prismaMock, auditMock);
    await expect(
      service.create(
        {
          patientId: 'p1',
          doctorId: 'd1',
          departmentId: 'dep1',
          scheduledStart: '2026-12-21T10:00:00Z',
          scheduledEnd: '2026-12-21T10:30:00Z',
          reason: 'Cardiology consult',
        },
        actor,
      ),
    ).rejects.toThrow(ConflictException);
  });
});
