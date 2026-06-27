import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private auth = inject(AuthService);
  private socket?: Socket;

  connect(): void {
    if (this.socket?.connected) return;
    const token = localStorage.getItem('meld_access_token');
    this.socket = io('/ws', {
      auth: { token },
      transports: ['websocket'],
    });
    this.socket.on('connect', () => console.log('[ws] connected'));
    this.socket.on('disconnect', () => console.log('[ws] disconnected'));
  }

  joinProject(projectId: string): void {
    this.socket?.emit('join:project', projectId);
  }

  leaveProject(projectId: string): void {
    this.socket?.emit('leave:project', projectId);
  }

  on(event: string, cb: (payload: unknown) => void): void {
    this.socket?.on(event, cb);
  }

  off(event: string, cb?: (payload: unknown) => void): void {
    this.socket?.off(event, cb);
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = undefined;
  }
}
