import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Project, BoardColumn } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private http = inject(HttpClient);

  list(organizationId: string): Observable<Project[]> {
    return this.http.get<Project[]>(`/api/v1/organizations/${organizationId}/projects`);
  }

  get(projectId: string): Observable<Project> {
    return this.http.get<Project>(`/api/v1/projects/${projectId}`);
  }

  columns(projectId: string): Observable<BoardColumn[]> {
    return this.http.get<BoardColumn[]>(`/api/v1/projects/${projectId}/columns`);
  }

  create(organizationId: string, name: string, slug: string, description?: string): Observable<Project> {
    return this.http.post<Project>(`/api/v1/organizations/${organizationId}/projects`, {
      name,
      slug,
      description,
    });
  }
}
