import { PrismaClient, UserRole, AcuityLevel, BedStatus, BillingStatus, ShiftType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { SEED_DEPARTMENTS, SEED_WARDS, SEED_PATIENTS } from './seed-data';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.count();
  if (existing > 0) {
    console.log('Seed skipped: CareGrid database already contains records.');
    return;
  }

  const passwordHash = await bcrypt.hash('CareGrid!2026', 10);
  const admin = await prisma.user.create({
    data: { email: 'admin@caregrid.local', passwordHash, fullName: 'Dr. Maya Nair (Ops Director)', role: UserRole.ADMIN },
  });
  const docUser = await prisma.user.create({
    data: { email: 'doctor@caregrid.local', passwordHash, fullName: 'Dr. Rohan Kapoor', role: UserRole.DOCTOR },
  });
  const nurseUser = await prisma.user.create({
    data: { email: 'nurse@caregrid.local', passwordHash, fullName: 'Nurse Clara Bennett', role: UserRole.NURSE },
  });
  await prisma.user.create({
    data: { email: 'billing@caregrid.local', passwordHash, fullName: 'Samir Patel (Revenue Ops)', role: UserRole.BILLING },
  });

  const deptMap = new Map<string, string>();
  for (const d of SEED_DEPARTMENTS) {
    const created = await prisma.department.create({ data: d });
    deptMap.set(d.code, created.id);
  }

  const staff1 = await prisma.staffMember.create({
    data: { employeeCode: 'STF-101', fullName: 'Dr. Rohan Kapoor', roleTitle: 'Attending Cardiologist', specialty: 'Cardiology', departmentId: deptMap.get('CARD')!, userId: docUser.id },
  });
  const staff2 = await prisma.staffMember.create({
    data: { employeeCode: 'STF-102', fullName: 'Dr. Liam Vance', roleTitle: 'Critical Care Physician', specialty: 'Intensivist', departmentId: deptMap.get('ICU')! },
  });
  const staff3 = await prisma.staffMember.create({
    data: { employeeCode: 'STF-103', fullName: 'Nurse Clara Bennett', roleTitle: 'Charge Nurse', specialty: 'Emergency Triage', departmentId: deptMap.get('ED')!, userId: nurseUser.id },
  });
  const staff4 = await prisma.staffMember.create({
    data: { employeeCode: 'STF-104', fullName: 'Dr. Sofia Alvarez', roleTitle: 'Pediatrician', specialty: 'Pediatrics', departmentId: deptMap.get('PEDS')! },
  });

  const bedMap = new Map<string, string>();
  for (const w of SEED_WARDS) {
    const ward = await prisma.ward.create({ data: { code: w.code, name: w.name, departmentId: deptMap.get(w.deptCode)! } });
    for (const code of w.beds) {
      const bed = await prisma.bed.create({
        data: { bedCode: code, roomNumber: code.split('-')[1], bedType: w.deptCode === 'ICU' ? 'ICU_MONITORED' : 'STANDARD', wardId: ward.id },
      });
      bedMap.set(code, bed.id);
    }
  }

  const patients = [];
  for (const p of SEED_PATIENTS) {
    patients.push(await prisma.patient.create({
      data: { mrn: p.mrn, firstName: p.firstName, lastName: p.lastName, dateOfBirth: new Date(p.dob), gender: p.gender, phone: p.phone, allergies: p.allergies, emergencyContact: p.emergencyContact },
    }));
  }

  await prisma.bed.update({ where: { id: bedMap.get('ICU-201')! }, data: { status: BedStatus.OCCUPIED } });
  await prisma.bed.update({ where: { id: bedMap.get('CARD-301')! }, data: { status: BedStatus.OCCUPIED } });
  await prisma.bed.update({ where: { id: bedMap.get('ED-101')! }, data: { status: BedStatus.OCCUPIED } });
  await prisma.bed.update({ where: { id: bedMap.get('GM-402')! }, data: { status: BedStatus.CLEANING } });

  const adm1 = await prisma.admission.create({
    data: { admissionCode: 'ADM-2026-001', patientId: patients[0].id, departmentId: deptMap.get('ICU')!, bedId: bedMap.get('ICU-201')!, attendingId: staff2.id, acuity: AcuityLevel.CRITICAL, chiefComplaint: 'Acute decompensated heart failure' },
  });
  const adm2 = await prisma.admission.create({
    data: { admissionCode: 'ADM-2026-002', patientId: patients[2].id, departmentId: deptMap.get('CARD')!, bedId: bedMap.get('CARD-301')!, attendingId: staff1.id, acuity: AcuityLevel.HIGH, chiefComplaint: 'Unstable angina observation' },
  });
  await prisma.admission.create({
    data: { admissionCode: 'ADM-2026-003', patientId: patients[1].id, departmentId: deptMap.get('ED')!, bedId: bedMap.get('ED-101')!, attendingId: staff3.id, acuity: AcuityLevel.MEDIUM, chiefComplaint: 'High fever and dehydration' },
  });
  const admDischarged = await prisma.admission.create({
    data: { admissionCode: 'ADM-2026-004', patientId: patients[4].id, departmentId: deptMap.get('GMED')!, bedId: bedMap.get('GM-402')!, attendingId: staff1.id, acuity: AcuityLevel.LOW, chiefComplaint: 'Post-op recovery monitoring', status: 'DISCHARGED', dischargedAt: new Date() },
  });

  const now = new Date();
  const plusHrs = (h: number) => new Date(now.getTime() + h * 3600000);
  await prisma.appointment.createMany({
    data: [
      { patientId: patients[3].id, doctorId: staff4.id, departmentId: deptMap.get('PEDS')!, scheduledStart: plusHrs(1), scheduledEnd: plusHrs(1.5), reason: 'Pediatric asthma follow-up' },
      { patientId: patients[5].id, doctorId: staff1.id, departmentId: deptMap.get('CARD')!, scheduledStart: plusHrs(2), scheduledEnd: plusHrs(2.5), reason: 'ECG & lipid panel review' },
    ],
  });

  await prisma.staffShift.createMany({
    data: [
      { staffId: staff1.id, departmentId: deptMap.get('CARD')!, shiftType: ShiftType.MORNING, shiftStart: plusHrs(-2), shiftEnd: plusHrs(6), notes: 'Seeded morning cardiology coverage' },
      { staffId: staff2.id, departmentId: deptMap.get('ICU')!, shiftType: ShiftType.ON_CALL, shiftStart: plusHrs(-1), shiftEnd: plusHrs(11), notes: 'Seeded ICU intensivist duty' },
      { staffId: staff3.id, departmentId: deptMap.get('ED')!, shiftType: ShiftType.MORNING, shiftStart: plusHrs(-3), shiftEnd: plusHrs(5), notes: 'Seeded ED triage lead' },
    ],
  });

  await prisma.billingHandoff.create({
    data: {
      admissionId: admDischarged.id,
      status: BillingStatus.DRAFT,
      totalCents: 45000,
      items: { create: [{ code: 'BED-GM-01', description: 'General Medicine Ward Day', quantity: 1, unitCents: 30000 }, { code: 'CONS-01', description: 'Attending Discharge Consultation', quantity: 1, unitCents: 15000 }] },
    },
  });
  await prisma.billingHandoff.create({
    data: {
      admissionId: adm1.id,
      status: BillingStatus.DRAFT,
      totalCents: 120000,
      items: { create: [{ code: 'BED-ICU-01', description: 'ICU Monitored Bed Day', quantity: 1, unitCents: 95000 }, { code: 'VENT-01', description: 'Telemetry & Respiratory Support', quantity: 1, unitCents: 25000 }] },
    },
  });
  await prisma.billingHandoff.create({
    data: {
      admissionId: adm2.id,
      status: BillingStatus.DRAFT,
      totalCents: 55000,
      items: { create: [{ code: 'CARD-OBS', description: 'Cardiac Telemetry Bed', quantity: 1, unitCents: 55000 }] },
    },
  });

  await prisma.auditLog.create({
    data: { actorId: admin.id, actorEmail: admin.email, actorRole: admin.role, action: 'SEED_INIT', resourceType: 'SYSTEM', resourceId: 'caregrid', summary: 'Initialized CareGrid demonstration dataset' },
  });
  console.log('CareGrid seed completed successfully.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
