import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('CareGrid API Integration (PostgreSQL + Redis + BullMQ)', () => {
  let app: INestApplication;
  let adminToken: string;
  let billingToken: string;
  let createdPatientId: string;
  let createdAdmissionId: string;
  let createdBedId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.useGlobalFilters(new GlobalHttpExceptionFilter());
    await app.init();
  }, 20000);

  afterAll(async () => {
    await app.close();
  });

  it('reports live postgres and redis health', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.dependencies.postgres).toBe('up');
    expect(res.body.dependencies.redis).toBe('up');
  });

  it('rejects unauthenticated access and authenticates seeded roles', async () => {
    await request(app.getHttpServer()).get('/api/dashboard/summary').expect(401);

    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@caregrid.local', password: 'CareGrid!2026' })
      .expect(201);
    adminToken = adminLogin.body.accessToken;
    expect(adminToken).toBeTruthy();

    const billingLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'billing@caregrid.local', password: 'CareGrid!2026' })
      .expect(201);
    billingToken = billingLogin.body.accessToken;
  });

  it('enforces RBAC on patient creation for BILLING role', async () => {
    await request(app.getHttpServer())
      .post('/api/patients')
      .set('Authorization', `Bearer ${billingToken}`)
      .send({
        firstName: 'Test',
        lastName: 'Blocked',
        dateOfBirth: '1990-01-01',
        gender: 'Female',
        phone: '+91-90000-00000',
        emergencyContact: 'Contact',
      })
      .expect(403);
  });

  it('executes patient registration -> admission -> discharge -> BullMQ billing handoff', async () => {
    const patientRes = await request(app.getHttpServer())
      .post('/api/patients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        firstName: 'Integration',
        lastName: 'Patient',
        dateOfBirth: '1982-07-11',
        gender: 'Male',
        phone: '+91-98111-22334',
        allergies: 'Aspirin',
        emergencyContact: 'Relative (+91-98111-22335)',
      })
      .expect(201);
    createdPatientId = patientRes.body.id;

    const bedsRes = await request(app.getHttpServer())
      .get('/api/beds?status=AVAILABLE')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const availableBed = bedsRes.body[0];
    createdBedId = availableBed.id;

    const staffRes = await request(app.getHttpServer())
      .get('/api/departments/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const admRes = await request(app.getHttpServer())
      .post('/api/admissions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        patientId: createdPatientId,
        departmentId: availableBed.ward.department.id,
        bedId: createdBedId,
        attendingId: staffRes.body[0].id,
        acuity: 'HIGH',
        chiefComplaint: 'Integration workflow validation',
      })
      .expect(201);
    createdAdmissionId = admRes.body.id;

    const dischargeRes = await request(app.getHttpServer())
      .post(`/api/admissions/${createdAdmissionId}/discharge`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);
    expect(dischargeRes.body.status).toBe('DISCHARGED');
    expect(dischargeRes.body.bed.status).toBe('CLEANING');

    const handoffId = dischargeRes.body.billingHandoff.id;
    await request(app.getHttpServer())
      .post(`/api/billing/${handoffId}/charges`)
      .set('Authorization', `Bearer ${billingToken}`)
      .send({ code: 'LAB-01', description: 'Complete Blood Count', quantity: 1, unitCents: 5000 })
      .expect(201);

    const queueRes = await request(app.getHttpServer())
      .post(`/api/billing/${handoffId}/handoff`)
      .set('Authorization', `Bearer ${billingToken}`)
      .expect(201);
    expect(queueRes.body.status).toBe('QUEUED');

    // Wait briefly for BullMQ worker to complete the handoff job
    await new Promise((r) => setTimeout(r, 800));
    const listRes = await request(app.getHttpServer())
      .get('/api/billing')
      .set('Authorization', `Bearer ${billingToken}`)
      .expect(200);
    const processed = listRes.body.find((h: { id: string }) => h.id === handoffId);
    expect(processed.status).toBe('HANDED_OFF');
    expect(processed.handoffRef).toMatch(/^BH-/);

    // Restore bed back to AVAILABLE for subsequent E2E tests
    await request(app.getHttpServer())
      .patch(`/api/beds/${createdBedId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'AVAILABLE' })
      .expect(200);
  });

  it('returns 404 on unknown patientId during admission instead of 500', async () => {
    const bedsRes = await request(app.getHttpServer())
      .get('/api/beds?status=AVAILABLE')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const staffRes = await request(app.getHttpServer())
      .get('/api/departments/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/admissions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        patientId: '00000000-0000-4000-8000-000000000000',
        departmentId: bedsRes.body[0].ward.department.id,
        bedId: bedsRes.body[0].id,
        attendingId: staffRes.body[0].id,
        acuity: 'LOW',
        chiefComplaint: 'Unknown patient check',
      })
      .expect(404);
  });
});
