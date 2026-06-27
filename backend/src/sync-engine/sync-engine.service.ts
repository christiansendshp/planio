import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ActorType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GitService } from '../git/git.service';
import { FrontmatterService, TaskFrontmatter } from './frontmatter.service';
import { RealtimeGateway, RealtimeEvent } from '../realtime/realtime.gateway';

export interface CardActor {
  type: ActorType;
  userId?: string;
  agentId?: string;
  name: string;
  email: string;
}

@Injectable()
export class SyncEngineService {
  private readonly logger = new Logger(SyncEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly git: GitService,
    private readonly fm: FrontmatterService,
    private readonly realtime: RealtimeGateway,
  ) {}

  /** UI → .md → commit → índice. Escribe el archivo, commitea y reindexa. */
  async persistCard(
    projectId: string,
    fm: TaskFrontmatter,
    body: string,
    actor: CardActor,
  ): Promise<{ task: any; commitHash: string | null }> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, organizationId: true },
    });
    if (!project) throw new NotFoundException('Proyecto no encontrado');

    const relPath = this.filePathFor(fm.id);
    const content = this.fm.serialize(fm, body);
    await this.git.writeFile(projectId, relPath, content);

    const commitHash = await this.git.commit(
      projectId,
      `${actor.type === 'HUMAN' ? 'ui' : 'agent'}: ${fm.id} ${fm.title}`,
      { name: actor.name, email: actor.email },
    );

    const task = await this.indexCardFromMd(projectId, relPath, commitHash);
    return { task, commitHash };
  }

  /** Lee y parsea el .md de una tarjeta. */
  async readCard(projectId: string, key: string) {
    const relPath = this.filePathFor(key);
    const raw = await this.git.readFile(projectId, relPath);
    return this.fm.parse(raw);
  }

  /** Archivo → índice. Parsea el .md y hace upsert del Task + dependencias. */
  async indexCardFromMd(projectId: string, relPath: string, commitHash?: string | null) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, organizationId: true },
    });
    if (!project) throw new NotFoundException('Proyecto no encontrado');

    const raw = await this.git.readFile(projectId, relPath);
    const { data, body } = this.fm.parse(raw);

    const statusColumn = await this.prisma.boardColumn.findUnique({
      where: { projectId_key: { projectId, key: data.status } },
    });

    let assigneeId: string | undefined;
    if (data.assignee) {
      const user = await this.prisma.user.findUnique({
        where: { email: data.assignee },
        select: { id: true },
      });
      assigneeId = user?.id;
    }

    let parentId: string | undefined;
    if (data.parent) {
      const parent = await this.prisma.task.findUnique({
        where: { projectId_key: { projectId, key: data.parent } },
        select: { id: true },
      });
      parentId = parent?.id;
    }

    const priority = this.fm.normalizePriority(data.priority);

    const task = await this.prisma.task.upsert({
      where: { projectId_key: { projectId, key: data.id } },
      create: {
        key: data.id,
        organizationId: project.organizationId,
        projectId,
        filePath: relPath,
        currentCommitHash: commitHash ?? null,
        title: data.title,
        status: data.status,
        statusColumnId: statusColumn?.id ?? null,
        priority: priority,
        assigneeEmail: data.assignee,
        assigneeId,
        startDate: data.start_date ? new Date(data.start_date) : null,
        dueDate: data.due_date ? new Date(data.due_date) : null,
        estimate: data.estimate,
        parentId,
        tags: data.tags ?? [],
        tokenBudgetUsed: data.token_budget_used ?? 0,
        bodyText: body,
      },
      update: {
        filePath: relPath,
        currentCommitHash: commitHash ?? undefined,
        title: data.title,
        status: data.status,
        statusColumnId: statusColumn?.id ?? null,
        priority: priority,
        assigneeEmail: data.assignee,
        assigneeId,
        startDate: data.start_date ? new Date(data.start_date) : null,
        dueDate: data.due_date ? new Date(data.due_date) : null,
        estimate: data.estimate,
        parentId,
        tags: data.tags ?? [],
        tokenBudgetUsed: data.token_budget_used ?? 0,
        bodyText: body,
      },
    });

    // reconstruir dependencias
    await this.prisma.taskDependency.deleteMany({ where: { taskId: task.id } });
    if (data.dependencies && data.dependencies.length) {
      for (const depKey of data.dependencies) {
        const dep = await this.prisma.task.findUnique({
          where: { projectId_key: { projectId, key: depKey } },
          select: { id: true },
        });
        if (dep) {
          await this.prisma.taskDependency.upsert({
            where: { taskId_dependsOnId: { taskId: task.id, dependsOnId: dep.id } },
            create: { taskId: task.id, dependsOnId: dep.id },
            update: {},
          });
        }
      }
    }

    return task;
  }

  /** Reindexa todo el proyecto desde Git (verdad canónica). */
  async reindexProject(projectId: string) {
    const files = await this.git.listMarkdownFiles(projectId);
    const commitHash = await this.git.currentCommit(projectId);
    const tasks = [];
    for (const relPath of files) {
      try {
        tasks.push(await this.indexCardFromMd(projectId, relPath, commitHash));
      } catch (e) {
        this.logger.warn(`No se pudo indexar ${relPath}: ${(e as Error).message}`);
      }
    }
    return { reindexed: tasks.length };
  }

  /** Cambia el status en el .md y reindexa → la tarjeta se mueve de columna. */
  async transitionStatus(
    projectId: string,
    key: string,
    newStatus: string,
    actor: CardActor,
  ) {
    const relPath = this.filePathFor(key);
    const raw = await this.git.readFile(projectId, relPath);
    const { data, body } = this.fm.parse(raw);
    const oldStatus = data.status;
    data.status = newStatus;
    data.updated_at = new Date().toISOString();
    const content = this.fm.serialize(data, body);
    await this.git.writeFile(projectId, relPath, content);
    const commitHash = await this.git.commit(
      projectId,
      `${actor.type === 'HUMAN' ? 'ui' : 'agent'}: ${key} ${oldStatus}→${newStatus}`,
      { name: actor.name, email: actor.email },
    );
    const task = await this.indexCardFromMd(projectId, relPath, commitHash);
    return { task, oldStatus, newStatus, commitHash };
  }

  notify(projectId: string, event: RealtimeEvent, payload: unknown) {
    this.realtime.notifyProject(projectId, event, payload);
  }

  filePathFor(key: string): string {
    return `${key}.md`;
  }

  async deleteCardFile(projectId: string, key: string, actor: CardActor) {
    const relPath = this.filePathFor(key);
    await this.git.deleteFile(projectId, relPath);
    await this.git.commit(
      projectId,
      `${actor.type === 'HUMAN' ? 'ui' : 'agent'}: delete ${key}`,
      { name: actor.name, email: actor.email },
    );
  }
}
