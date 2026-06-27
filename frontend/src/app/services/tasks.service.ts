import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Task } from '../models/models';

export interface CreateTaskInput {
  title: string;
  status?: string;
  priority?: string;
  assignee?: string;
  start_date?: string;
  due_date?: string;
  estimate?: number;
  dependencies?: string[];
  parent?: string;
  tags?: string[];
  body?: string;
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private http = inject(HttpClient);

  list(projectId: string): Observable<Task[]> {
    return this.http.get<Task[]>(`/api/v1/projects/${projectId}/tasks`);
  }

  get(projectId: string, key: string): Observable<Task> {
    return this.http.get<Task>(`/api/v1/projects/${projectId}/tasks/${key}`);
  }

  create(projectId: string, input: CreateTaskInput): Observable<Task> {
    return this.http.post<Task>(`/api/v1/projects/${projectId}/tasks`, input);
  }

  update(projectId: string, key: string, input: UpdateTaskInput): Observable<Task> {
    return this.http.patch<Task>(`/api/v1/projects/${projectId}/tasks/${key}`, input);
  }

  transition(projectId: string, key: string, status: string): Observable<Task> {
    return this.http.post<Task>(`/api/v1/projects/${projectId}/tasks/${key}/transition`, { status });
  }

  remove(projectId: string, key: string): Observable<unknown> {
    return this.http.delete(`/api/v1/projects/${projectId}/tasks/${key}`);
  }
}
