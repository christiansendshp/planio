import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoleScope } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { OrganizationsService } from '../organizations/organizations.service';
import { GitService } from '../git/git.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateColumnDto } from './dto/create-column.dto';
import { PROJECT_ROLES } from '../shared/rbac/role-definitions';

export const DEFAULT_COLUMNS: { key: string; label: string; isInitial?: boolean; isTerminal?: boolean }[] = [
  { key: 'analisis', label: 'Análisis', isInitial: true },
  { key: 'roadmap', label: 'Roadmap' },
  { key: 'desarrollo', label: 'Desarrollo' },
  { key: 'testing', label: 'Testing' },
  { key: 'productivo', label: 'Productivo', isTerminal: true },
];

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgs: OrganizationsService,
    private readonly git: GitService,
  ) {}

  async create(dto: CreateProjectDto, organizationId: string, creatorId: string) {
    await this.orgs.assertMember(organizationId, creatorId);

    const existing = await this.prisma.project.findUnique({
      where: { organizationId_slug: { organizationId, slug: dto.slug } },
    });
    if (existing) {
      throw new ConflictException('Ya existe un proyecto con ese slug en la organización');
    }

    const project = await this.prisma.$transaction(async (tx) => {
      const proj = await tx.project.create({
        data: {
          organizationId,
          name: dto.name,
          slug: dto.slug,
          description: dto.description,
        },
      });

      await tx.gitRepository.create({
        data: {
          projectId: proj.id,
          repoPath: `${proj.id}`,
          defaultBranch: 'main',
        },
      });

      await tx.boardColumn.createMany({
        data: DEFAULT_COLUMNS.map((c, idx) => ({
          projectId: proj.id,
          key: c.key,
          label: c.label,
          order: idx,
          isInitial: c.isInitial ?? false,
          isTerminal: c.isTerminal ?? false,
        })),
      });

      for (const role of PROJECT_ROLES) {
        await tx.role.create({
          data: {
            organizationId,
            scope: RoleScope.PROJECT,
            key: role.key,
            name: role.name,
            permissions: role.permissions,
            isSystem: role.isSystem,
          },
        });
      }

      return proj;
    });

    // assign creator as project_manager
    await this.assignDefaultRole(project.id, organizationId, creatorId, 'project_manager');

    // initialize git repo on disk
    await this.git.ensureRepo(project.id);

    return project;
  }

  async assignDefaultRole(
    projectId: string,
    organizationId: string,
    userId: string,
    roleKey: string,
  ) {
    const role = await this.prisma.role.findUnique({
      where: {
        organizationId_scope_key: {
          organizationId,
          scope: RoleScope.PROJECT,
          key: roleKey,
        },
      },
    });
    if (!role) return;
    await this.prisma.roleAssignment.upsert({
      where: {
        userId_roleId_scopeType_scopeId: {
          userId,
          roleId: role.id,
          scopeType: RoleScope.PROJECT,
          scopeId: projectId,
        },
      },
      create: {
        userId,
        roleId: role.id,
        scopeType: RoleScope.PROJECT,
        scopeId: projectId,
      },
      update: {},
    });
  }

  async list(organizationId: string, userId: string) {
    await this.orgs.assertMember(organizationId, userId);
    return this.prisma.project.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(projectId: string, userId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: { columns: { orderBy: { order: 'asc' } } },
    });
    if (!project || project.deletedAt) {
      throw new NotFoundException('Proyecto no encontrado');
    }
    await this.orgs.assertMember(project.organizationId, userId);
    return project;
  }

  async listColumns(projectId: string, userId: string) {
    const project = await this.get(projectId, userId);
    return project.columns;
  }

  async createColumn(projectId: string, dto: CreateColumnDto, userId: string) {
    const project = await this.get(projectId, userId);
    return this.prisma.boardColumn.create({
      data: {
        projectId: project.id,
        key: dto.key,
        label: dto.label,
        order: dto.order,
        isInitial: dto.isInitial ?? false,
        isTerminal: dto.isTerminal ?? false,
      },
    });
  }
}
