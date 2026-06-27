import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module';
import { SyncEngineModule } from '../sync-engine/sync-engine.module';
import { AuditModule } from '../audit/audit.module';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [ProjectsModule, SyncEngineModule, AuditModule],
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}
