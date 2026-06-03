import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Project } from '../models/project.model';
import { environment } from '../../environments/environment';

export interface CreateProjectDto {
  name: string;
  description: string;
  type: 'personal' | 'collaborative';
  plannedHours: number | null;
  status: string;
  members: { email: string; role: string }[];
}

@Injectable({ providedIn: 'root' })

export class ProjectApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/projects`;

  getAll(): Observable<Project[]> {
    return this.http.get<Project[]>(this.base);
  }

  getById(id: string): Observable<Project> {
    return this.http.get<Project>(`${this.base}/${id}`);
  }

  create(payload: CreateProjectDto): Observable<Project> {
    return this.http.post<Project>(this.base, payload);
  }

  update(id: string, payload: Partial<CreateProjectDto>): Observable<Project> {
    return this.http.patch<Project>(`${this.base}/${id}`, payload);
  }

  addMember(projectId: string, email: string, role: string): Observable<any> {
    return this.http.post(`${this.base}/${projectId}/members`, { email, role });
  }

  removeMember(projectId: string, userId: string): Observable<any> {
    return this.http.delete(`${this.base}/${projectId}/members/${userId}`);
  }

  updateMemberRole(projectId: string, userId: string, role: string): Observable<any> {
    return this.http.patch(`${this.base}/${projectId}/members/${userId}`, { role });
  }

  deleteProject(projectId: string): Observable<any> {
    return this.http.delete(`${this.base}/${projectId}`);
  }

  getReports(projectId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/${projectId}/reports`);
  }

  generateReports(projectId: string): Observable<any[]> {
    return this.http.post<any[]>(`${this.base}/${projectId}/reports/generate`, {});
  }
}