import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { BILLING_HANDOFF_QUEUE, BillingProcessor } from './billing.processor';

@Module({
  imports: [BullModule.registerQueue({ name: BILLING_HANDOFF_QUEUE })],
  controllers: [BillingController],
  providers: [BillingService, BillingProcessor],
})
export class BillingModule {}
