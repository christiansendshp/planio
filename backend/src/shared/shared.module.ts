import { Module } from '@nestjs/common';
import { PermissionsGuard } from './rbac/permissions.guard';

@Module({
  providers: [PermissionsGuard],
  exports: [PermissionsGuard],
})
export class SharedModule {}
