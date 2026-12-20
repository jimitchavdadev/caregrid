import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './audit/audit.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { DepartmentsModule } from './departments/departments.module';
import { PatientsModule } from './patients/patients.module';
import { BedsModule } from './beds/beds.module';
import { AdmissionsModule } from './admissions/admissions.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { RostersModule } from './rosters/rosters.module';
import { BillingModule } from './billing/billing.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 300 }]),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT_CLIENT ?? 6381),
      },
    }),
    PrismaModule,
    AuditModule,
    HealthModule,
    AuthModule,
    DepartmentsModule,
    PatientsModule,
    BedsModule,
    AdmissionsModule,
    AppointmentsModule,
    RostersModule,
    BillingModule,
    DashboardModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
