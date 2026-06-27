import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TransitionDto } from './dto/transition.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../auth/decorators/current-user.decorator';

@Controller('projects/:projectId/tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasks.create(projectId, dto, user);
  }

  @Get()
  list(
    @Param('projectId') projectId: string,
    @Query('status') status: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasks.list(projectId, user, status);
  }

  @Get(':key')
  get(@Param('projectId') projectId: string, @Param('key') key: string, @CurrentUser() user: AuthUser) {
    return this.tasks.get(projectId, key, user);
  }

  @Patch(':key')
  update(
    @Param('projectId') projectId: string,
    @Param('key') key: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasks.update(projectId, key, dto, user);
  }

  @Post(':key/transition')
  transition(
    @Param('projectId') projectId: string,
    @Param('key') key: string,
    @Body() dto: TransitionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasks.transition(projectId, key, dto, user);
  }

  @Delete(':key')
  remove(@Param('projectId') projectId: string, @Param('key') key: string, @CurrentUser() user: AuthUser) {
    return this.tasks.remove(projectId, key, user);
  }

  @Post('reindex')
  reindex(@Param('projectId') projectId: string, @CurrentUser() user: AuthUser) {
    return this.tasks.reindex(projectId, user);
  }
}
