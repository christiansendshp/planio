import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Organization } from '../models/models';

@Injectable({ providedIn: 'root' })
export class OrganizationsService {
  private http = inject(HttpClient);
  private base = '/api/v1/organizations';

  list(): Observable<Organization[]> {
    return this.http.get<Organization[]>(this.base);
  }

  get(id: string): Observable<Organization> {
    return this.http.get<Organization>(`${this.base}/${id}`);
  }

  create(name: string, slug: string): Observable<Organization> {
    return this.http.post<Organization>(this.base, { name, slug });
  }
}
