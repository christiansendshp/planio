import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoleScope } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { ORG_ADMIN_PERMISSIONS } from '../shared/rbac/role-definitions';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrganizationDto, creatorId: string) {
    const existing = await this.prisma.organization.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException('Ya existe una organización con ese slug');
    }

    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: { name: dto.name, slug: dto.slug },
      });

      const adminRole = await tx.role.create({
        data: {
          organizationId: org.id,
          scope: RoleScope.ORGANIZATION,
          key: 'org_admin',
          name: 'Admin de Organización',
          permissions: ORG_ADMIN_PERMISSIONS,
          isSystem: true,
        },
      });

      await tx.membership.create({
        data: { userId: creatorId, organizationId: org.id },
      });

      await tx.roleAssignment.create({
        data: {
          userId: creatorId,
          roleId: adminRole.id,
          scopeType: RoleScope.ORGANIZATION,
          scopeId: org.id,
        },
      });

      return org;
    });
  }

  async listForUser(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      include: { organization: true },
    });
    return memberships.map((m) => m.organization);
  }

  async get(id: string, userId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org || org.deletedAt) throw new NotFoundException('Organización no encontrada');
    await this.assertMember(id, userId);
    return org;
  }

  async listMembers(organizationId: string, userId: string) {
    await this.assertMember(organizationId, userId);
    const memberships = await this.prisma.membership.findMany({
      where: { organizationId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });
    return memberships;
  }

  async assertMember(organizationId: string, userId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_organizationId: { userId, organizationId },
      },
    });
    if (!membership) {
      throw new ForbiddenException('No pertenecés a esta organización');
    }
    return membership;
  }
}
