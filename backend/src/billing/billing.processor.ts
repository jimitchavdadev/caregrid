import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { BillingStatus } from '@prisma/client';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

export const BILLING_HANDOFF_QUEUE = 'billing-handoff';

export interface BillingHandoffJobData {
  handoffId: string;
  actorId?: string;
  actorEmail: string;
  actorRole: string;
}

@Processor(BILLING_HANDOFF_QUEUE)
export class BillingProcessor extends WorkerHost {
  private readonly logger = new Logger(BillingProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {
    super();
  }

  async process(job: Job<BillingHandoffJobData>): Promise<{ handoffRef: string }> {
    const { handoffId, actorId, actorEmail, actorRole } = job.data;
    const handoff = await this.prisma.billingHandoff.findUnique({
      where: { id: handoffId },
      include: { items: true, admission: true },
    });
    if (!handoff) {
      throw new Error(`Billing handoff ${handoffId} not found`);
    }
    const recomputedTotal = handoff.items.reduce((sum, item) => sum + item.quantity * item.unitCents, 0);
    const handoffRef = handoff.handoffRef ?? `BH-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;

    await this.prisma.billingHandoff.update({
      where: { id: handoffId },
      data: {
        status: BillingStatus.HANDED_OFF,
        totalCents: recomputedTotal,
        handoffRef,
        handedOffAt: new Date(),
      },
    });

    await this.audit.record({
      actorId,
      actorEmail,
      actorRole,
      action: 'BILLING_HANDOFF_PROCESSED',
      resourceType: 'BILLING_HANDOFF',
      resourceId: handoffId,
      summary: `BullMQ processed billing handoff ${handoffRef} (${recomputedTotal} cents)`,
    });

    this.logger.log(`Processed billing handoff ${handoffId} -> ${handoffRef}`);
    return { handoffRef };
  }
}
