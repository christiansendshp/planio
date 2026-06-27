import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  health(): { status: string; version: string } {
    return {
      status: 'ok',
      version: '0.0.1',
    };
  }

  @Get('health/readiness')
  readiness(): { status: string } {
    return { status: 'ready' };
  }

  @Get('health/liveness')
  liveness(): { status: string } {
    return { status: 'alive' };
  }
}
