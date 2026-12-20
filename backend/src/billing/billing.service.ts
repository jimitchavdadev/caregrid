import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { BillingStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { AddChargeItemDto } from './dto/billing.dto';
import { BILLING_HANDOFF_QUEUE, BillingHandoffJobData } from './billing.processor';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @InjectQueue(BILLING_HANDOFF_QUEUE) private readonly handoffQueue: Queue<BillingHandoffJobData>,
  ) {}

  findAll(status?: BillingStatus) {
    return this.prisma.billingHandoff.findMany({
      where: status ? { status } : undefined,
      include: {
        items: true,
        admission: { include: { patient: true, department: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async addCharge(handoffId: string, dto: AddChargeItemDto, actor: AuthUser) {
    const handoff = await this.prisma.billingHandoff.findUnique({ where: { id: handoffId } });
    if (!handoff) throw new NotFoundException('Billing handoff record not found');
    if (handoff.status !== BillingStatus.DRAFT) {
      throw new BadRequestException('Charges can only be added while handoff is in DRAFT status');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.billingChargeItem.create({
        data: {
          handoffId,
          code: dto.code.trim(),
          description: dto.description.trim(),
          quantity: dto.quantity,
          unitCents: dto.unitCents,
        },
      });
      const items = await tx.billingChargeItem.findMany({ where: { handoffId } });
      const totalCents = items.reduce((sum, i) => sum + i.quantity * i.unitCents, 0);
      return tx.billingHandoff.update({
        where: { id: handoffId },
        data: { totalCents },
        include: { items: true, admission: { include: { patient: true } } },
      });
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'BILLING_CHARGE_ADDED',
      resourceType: 'BILLING_HANDOFF',
      resourceId: handoffId,
      summary: `Added ${dto.code} (${dto.quantity}x${dto.unitCents}c) to billing handoff`,
    });
    return updated;
  }

  async submitHandoff(handoffId: string, actor: AuthUser) {
    const handoff = await this.prisma.billingHandoff.findUnique({
      where: { id: handoffId },
      include: { items: true },
    });
    if (!handoff) throw new NotFoundException('Billing handoff not found');
    if (handoff.status !== BillingStatus.DRAFT) {
      throw new BadRequestException('Handoff has already been queued or processed');
    }
    if (handoff.items.length === 0) {
      throw new BadRequestException('Cannot submit an empty billing handoff');
    }

    const job = await this.handoffQueue.add(
      'dispatch-billing-handoff',
      { handoffId, actorId: actor.id, actorEmail: actor.email, actorRole: actor.role },
      { attempts: 3, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: 50 },
    );

    const queued = await this.prisma.billingHandoff.update({
      where: { id: handoffId },
      data: { status: BillingStatus.QUEUED, jobId: String(job.id), queuedAt: new Date() },
      include: { items: true, admission: { include: { patient: true, department: true } } },
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'BILLING_HANDOFF_QUEUED',
      resourceType: 'BILLING_HANDOFF',
      resourceId: handoffId,
      summary: `Queued billing handoff job ${job.id}`,
    });
    return queued;
  }

  async settle(handoffId: string, actor: AuthUser) {
    const handoff = await this.prisma.billingHandoff.findUnique({ where: { id: handoffId } });
    if (!handoff) throw new NotFoundException('Billing handoff not found');
    if (handoff.status !== BillingStatus.HANDED_OFF) {
      throw new BadRequestException('Only HANDED_OFF records can be settled');
    }
    const settled = await this.prisma.billingHandoff.update({
      where: { id: handoffId },
      data: { status: BillingStatus.SETTLED, settledAt: new Date() },
      include: { items: true, admission: { include: { patient: true, department: true } } },
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'BILLING_SETTLED',
      resourceType: 'BILLING_HANDOFF',
      resourceId: handoffId,
      summary: `Settled billing handoff ${settled.handoffRef ?? handoffId}`,
    });
    return settled;
  }
}
