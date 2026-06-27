import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ActorType, MoscowPriority } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { SyncEngineService, CardActor } from '../sync-engine/sync-engine.service';
import { FrontmatterService, TaskFrontmatter } from '../sync-engine/frontmatter.service';
import { AuditService } from '../audit/audit.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { AuthUser } from '../auth/decorators/current-user.decorator';

function actorFromUser(user: AuthUser): CardActor {
  return {
    type: ActorType.HUMAN,
    userId: user.id,
    name: user.displayName,
    email: user.email,
  };
}

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly sync: SyncEngineService,
    private readonly fm: FrontmatterService,
    private readonly audit: AuditService,
  ) {}

  async create(projectId: string, dto: CreateTaskDto, user: AuthUser) {
    const project = await this.projects.get(projectId, user.id);
    const actor = actorFromUser(user);

    const status = dto.status ?? this.initialStatus(project.columns);
    const column = project.columns.find((c) => c.key === status);
    if (!column) {
      throw new BadRequestException(`status "${status}" no existe en el tablero`);
    }

    const key = await this.nextKey(projectId);
    const now = new Date().toISOString();

    const fm: TaskFrontmatter = {
      id: key,
      title: dto.title,
      status,
      priority: dto.priority
        ? this.fm.normalizePriority(dto.priority)
        : undefined,
      assignee: dto.assignee,
      start_date: dto.start_date,
      due_date: dto.due_date,
      estimate: dto.estimate,
      dependencies: dto.dependencies,
      parent: dto.parent,
      tags: dto.tags,
      created_by: user.email,
      created_at: now,
      updated_at: now,
      token_budget_used: 0,
    };

    const { task, commitHash } = await this.sync.persistCard(
      projectId,
      fm,
      dto.body ?? '',
      actor,
    );

    await this.audit.record({
      organizationId: project.organizationId,
      projectId,
      taskId: task.id,
      actorType: actor.type,
      actorUserId: actor.userId,
      action: 'TASK_CREATE',
      entityType: 'Task',
      entityId: task.id,
      gitCommitHash: commitHash ?? undefined,
      metadata: { key, title: dto.title, status } as any,
    });

    this.sync.notify(projectId, 'task:created', task);
    return task;
  }

  async list(projectId: string, user: AuthUser, status?: string) {
    await this.projects.get(projectId, user.id);
    return this.prisma.task.findMany({
      where: {
        projectId,
        deletedAt: null,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async get(projectId: string, key: string, user: AuthUser) {
    const project = await this.projects.get(projectId, user.id);
    const task = await this.prisma.task.findUnique({
      where: { projectId_key: { projectId, key } },
    });
    if (!task || task.deletedAt) {
      throw new NotFoundException('Tarea no encontrada');
    }
    let body = task.bodyText ?? '';
    try {
      const parsed = await this.sync.readCard(projectId, key);
      body = parsed.body;
    } catch {
      // keep stored bodyText
    }
    return { ...task, organizationId: project.organizationId, body };
  }

  async update(projectId: string, key: string, dto: UpdateTaskDto, user: AuthUser) {
    const project = await this.projects.get(projectId, user.id);
    const actor = actorFromUser(user);

    const parsed = await this.sync.readCard(projectId, key);
    const data = parsed.data;
    const body = parsed.body;
    const before = { ...data };

    if (dto.title !== undefined) data.title = dto.title;
    if (dto.status !== undefined) {
      const column = project.columns.find((c) => c.key === dto.status);
      if (!column) throw new BadRequestException('status inválido');
      data.status = dto.status;
    }
    if (dto.priority !== undefined)
      data.priority = this.fm.normalizePriority(dto.priority);
    if (dto.assignee !== undefined) data.assignee = dto.assignee;
    if (dto.start_date !== undefined) data.start_date = dto.start_date;
    if (dto.due_date !== undefined) data.due_date = dto.due_date;
    if (dto.estimate !== undefined) data.estimate = dto.estimate;
    if (dto.dependencies !== undefined) data.dependencies = dto.dependencies;
    if (dto.parent !== undefined) data.parent = dto.parent;
    if (dto.tags !== undefined) data.tags = dto.tags;
    data.updated_at = new Date().toISOString();

    const newBody = dto.body !== undefined ? dto.body : body;
    const { task, commitHash } = await this.sync.persistCard(
      projectId,
      data,
      newBody,
      actor,
    );

    await this.audit.record({
      organizationId: project.organizationId,
      projectId,
      taskId: task.id,
      actorType: actor.type,
      actorUserId: actor.userId,
      action: 'TASK_UPDATE',
      entityType: 'Task',
      entityId: task.id,
      gitCommitHash: commitHash ?? undefined,
      diff: { before, after: data } as any,
    });

    this.sync.notify(projectId, 'task:updated', task);
    return task;
  }

  async transition(projectId: string, key: string, dto: { status: string }, user: AuthUser) {
    const project = await this.projects.get(projectId, user.id);
    const actor = actorFromUser(user);
    const column = project.columns.find((c) => c.key === dto.status);
    if (!column) throw new BadRequestException('status inválido');

    const { task, oldStatus, newStatus, commitHash } = await this.sync.transitionStatus(
      projectId,
      key,
      dto.status,
      actor,
    );

    await this.audit.record({
      organizationId: project.organizationId,
      projectId,
      taskId: task.id,
      actorType: actor.type,
      actorUserId: actor.userId,
      action: 'TASK_STATUS_CHANGE',
      entityType: 'Task',
      entityId: task.id,
      gitCommitHash: commitHash ?? undefined,
      diff: { from: oldStatus, to: newStatus } as any,
    });

    this.sync.notify(projectId, 'task:moved', task);
    return task;
  }

  async remove(projectId: string, key: string, user: AuthUser) {
    const project = await this.projects.get(projectId, user.id);
    const actor = actorFromUser(user);
    const task = await this.prisma.task.findUnique({
      where: { projectId_key: { projectId, key } },
    });
    if (!task || task.deletedAt) {
      throw new NotFoundException('Tarea no encontrada');
    }

    await this.sync.deleteCardFile(projectId, key, actor);
    await this.prisma.task.update({
      where: { id: task.id },
      data: { deletedAt: new Date() },
    });

    await this.audit.record({
      organizationId: project.organizationId,
      projectId,
      taskId: task.id,
      actorType: actor.type,
      actorUserId: actor.userId,
      action: 'TASK_DELETE',
      entityType: 'Task',
      entityId: task.id,
      metadata: { key } as any,
    });

    this.sync.notify(projectId, 'task:deleted', { id: task.id, key });
    return { id: task.id, key };
  }

  async reindex(projectId: string, user: AuthUser) {
    await this.projects.get(projectId, user.id);
    return this.sync.reindexProject(projectId);
  }

  private async nextKey(projectId: string): Promise<string> {
    const tasks = await this.prisma.task.findMany({
      where: { projectId, key: { startsWith: 'TASK-' } },
      select: { key: true },
    });
    let max = 0;
    for (const t of tasks) {
      const n = Number(t.key.replace('TASK-', ''));
      if (!Number.isNaN(n) && n > max) max = n;
    }
    return `TASK-${String(max + 1).padStart(4, '0')}`;
  }

  private initialStatus(columns: { isInitial: boolean; key: string }[]): string {
    const initial = columns.find((c) => c.isInitial);
    return initial?.key ?? columns[0]?.key ?? 'analisis';
  }
}
