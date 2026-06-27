import { Module } from '@nestjs/common';
import { GitModule } from '../git/git.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { SyncEngineService } from './sync-engine.service';
import { FrontmatterService } from './frontmatter.service';

@Module({
  imports: [GitModule, RealtimeModule],
  providers: [SyncEngineService, FrontmatterService],
  exports: [SyncEngineService, FrontmatterService],
})
export class SyncEngineModule {}
