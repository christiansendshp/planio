import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

export type RealtimeEvent =
  | 'task:created'
  | 'task:updated'
  | 'task:moved'
  | 'task:deleted';

@WebSocketGateway({
  namespace: 'ws',
  cors: { origin: process.env.CORS_ORIGIN || '*', credentials: true },
})
export class RealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(private readonly jwt: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers?.authorization as string)?.replace(
          'Bearer ',
          '',
        );
      if (!token) throw new Error('no token');

      const payload = this.jwt.verify(token, {
        secret: process.env.JWT_ACCESS_SECRET || 'meld-dev-access-secret',
      });
      (client.data as { userId: string }).userId = payload.sub;
    } catch (e) {
      this.logger.warn(`Conexión WS rechazada: ${(e as Error).message}`);
      client.disconnect();
    }
  }

  @SubscribeMessage('join:project')
  handleJoinProject(
    @MessageBody() projectId: string,
    @ConnectedSocket() client: Socket,
  ) {
    const room = `project:${projectId}`;
    client.join(room);
    return { event: 'joined', data: { room } };
  }

  @SubscribeMessage('leave:project')
  handleLeaveProject(
    @MessageBody() projectId: string,
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(`project:${projectId}`);
    return { event: 'left', data: { room: `project:${projectId}` } };
  }

  notifyProject(projectId: string, event: RealtimeEvent, payload: unknown) {
    this.server?.to(`project:${projectId}`).emit(event, payload);
  }
}
