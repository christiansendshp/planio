import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateColumnDto } from './dto/create-column.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../auth/decorators/current-user.decorator';

@Controller('organizations/:organizationId/projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Post()
  create(
    @Param('organizationId') organizationId: string,
    @Body() dto: CreateProjectDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.create(dto, organizationId, user.id);
  }

  @Get()
  list(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.list(organizationId, user.id);
  }

  @Get(':projectId')
  get(@Param('projectId') projectId: string, @CurrentUser() user: AuthUser) {
    return this.projects.get(projectId, user.id);
  }

  @Get(':projectId/columns')
  columns(@Param('projectId') projectId: string, @CurrentUser() user: AuthUser) {
    return this.projects.listColumns(projectId, user.id);
  }

  @Post(':projectId/columns')
  createColumn(
    @Param('projectId') projectId: string,
    @Body() dto: CreateColumnDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.createColumn(projectId, dto, user.id);
  }
}
