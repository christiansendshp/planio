import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthResult, AuthUser } from '../models/models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private base = '/api/v1/auth';

  login(email: string, password: string): Observable<AuthResult> {
    return this.http.post<AuthResult>(`${this.base}/login`, { email, password });
  }

  register(email: string, password: string, displayName: string): Observable<AuthResult> {
    return this.http.post<AuthResult>(`${this.base}/register`, {
      email,
      password,
      displayName,
    });
  }

  me(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.base}/me`);
  }

  saveSession(res: AuthResult): void {
    localStorage.setItem('meld_access_token', res.accessToken);
    localStorage.setItem('meld_refresh_token', res.refreshToken);
    localStorage.setItem('meld_user', JSON.stringify(res.user));
  }

  clearSession(): void {
    localStorage.removeItem('meld_access_token');
    localStorage.removeItem('meld_refresh_token');
    localStorage.removeItem('meld_user');
  }

  currentUser(): AuthUser | null {
    const raw = localStorage.getItem('meld_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('meld_access_token');
  }
}
