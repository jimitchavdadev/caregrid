import { ConflictException, BadRequestException } from '@nestjs/common';
import { AdmissionStatus, BedStatus, UserRole } from '@prisma/client';
import { AdmissionsService } from '../src/admissions/admissions.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuditService } from '../src/audit/audit.service';

describe('AdmissionsService', () => {
  const actor = { id: 'u1', email: 'doc@caregrid.local', fullName: 'Dr. Test', role: UserRole.DOCTOR };
  let auditMock: { record: jest.Mock };

  beforeEach(() => {
    auditMock = { record: jest.fn().mockResolvedValue(undefined) };
  });

  it('prevents admitting a patient who already has an active admission', async () => {
    const tx = {
      patient: { findUnique: jest.fn().mockResolvedValue({ id: 'p1' }) },
      department: { findUnique: jest.fn().mockResolvedValue({ id: 'd1' }) },
      staffMember: { findUnique: jest.fn().mockResolvedValue({ id: 's1' }) },
      admission: { findFirst: jest.fn().mockResolvedValue({ id: 'adm-1', status: AdmissionStatus.ACTIVE }) },
    };
    const prismaMock = {
      $transaction: jest.fn((fn: (t: unknown) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaService;

    const service = new AdmissionsService(prismaMock, auditMock as unknown as AuditService);
    await expect(
      service.admit(
        {
          patientId: 'p1',
          departmentId: 'd1',
          bedId: 'b1',
          attendingId: 's1',
          acuity: 'HIGH',
          chiefComplaint: 'Shortness of breath',
        },
        actor,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents occupying a non-available bed', async () => {
    const tx = {
      patient: { findUnique: jest.fn().mockResolvedValue({ id: 'p1' }) },
      department: { findUnique: jest.fn().mockResolvedValue({ id: 'd1' }) },
      staffMember: { findUnique: jest.fn().mockResolvedValue({ id: 's1' }) },
      admission: { findFirst: jest.fn().mockResolvedValue(null) },
      bed: { findUnique: jest.fn().mockResolvedValue({ id: 'b1', bedCode: 'ICU-201', status: BedStatus.OCCUPIED }) },
    };
    const prismaMock = {
      $transaction: jest.fn((fn: (t: unknown) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaService;

    const service = new AdmissionsService(prismaMock, auditMock as unknown as AuditService);
    await expect(
      service.admit(
        {
          patientId: 'p1',
          departmentId: 'd1',
          bedId: 'b1',
          attendingId: 's1',
          acuity: 'CRITICAL',
          chiefComplaint: 'Chest pain',
        },
        actor,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects discharging an already discharged admission', async () => {
    const tx = {
      admission: { findUnique: jest.fn().mockResolvedValue({ id: 'adm-2', status: AdmissionStatus.DISCHARGED }) },
    };
    const prismaMock = {
      $transaction: jest.fn((fn: (t: unknown) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaService;

    const service = new AdmissionsService(prismaMock, auditMock as unknown as AuditService);
    await expect(service.discharge('adm-2', actor)).rejects.toThrow(BadRequestException);
  });
});
