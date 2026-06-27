import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../auth/decorators/current-user.decorator';
import { ProjectsService } from '../projects/projects.service';

@Controller('projects/:projectId/audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(
    private readonly audit: AuditService,
    private readonly projects: ProjectsService,
  ) {}

  @Get()
  async list(
    @Param('projectId') projectId: string,
    @Query('taskId') taskId: string | undefined,
    @Query('limit') limit: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    await this.projects.get(projectId, user.id);
    if (taskId) {
      return this.audit.listForTask(taskId, limit ? Number(limit) : undefined);
    }
    return this.audit.listForProject(projectId, limit ? Number(limit) : undefined);
  }
}
