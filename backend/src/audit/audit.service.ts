import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { getActiveTraceId } from '../telemetry/otel';

export interface RecordAuditInput {
  actorId?: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordAuditInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: input.actorId,
        actorEmail: input.actorEmail,
        actorRole: input.actorRole,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        summary: input.summary,
        traceId: getActiveTraceId() ?? null,
      },
    });
  }

  async list(filters: { resourceType?: string; action?: string; limit?: number }) {
    const take = Math.min(Math.max(filters.limit ?? 50, 1), 200);
    return this.prisma.auditLog.findMany({
      where: {
        resourceType: filters.resourceType || undefined,
        action: filters.action || undefined,
      },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
