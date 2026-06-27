import { Injectable } from '@nestjs/common';
import { ActorType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntry {
  organizationId: string;
  projectId?: string;
  taskId?: string;
  actorType: ActorType;
  actorUserId?: string;
  actorAgentId?: string;
  action: string;
  entityType: string;
  entityId: string;
  gitCommitHash?: string;
  diff?: Prisma.InputJsonValue;
  metadata?: Prisma.InputJsonValue;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  record(entry: AuditEntry) {
    return this.prisma.auditLog.create({
      data: {
        organizationId: entry.organizationId,
        projectId: entry.projectId,
        taskId: entry.taskId,
        actorType: entry.actorType,
        actorUserId: entry.actorUserId,
        actorAgentId: entry.actorAgentId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        gitCommitHash: entry.gitCommitHash,
        diff: entry.diff,
        metadata: entry.metadata,
      },
    });
  }

  listForProject(projectId: string, limit = 50) {
    return this.prisma.auditLog.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  listForTask(taskId: string, limit = 50) {
    return this.prisma.auditLog.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
