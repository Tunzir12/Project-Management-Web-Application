import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Task } from '../models/task.model';
import { environment } from '../../environments/environment';

export interface CreateTaskDto {
  title: string;
  description: string;
  endDate: string | null;
  workedHours: number;
  status: string;
  assignedMemberId: string | null;
}

@Injectable({ providedIn: 'root' })
export class TaskApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/projects`;

  getTasks(projectId: string): Observable<Task[]> {
    return this.http.get<Task[]>(`${this.base}/${projectId}/tasks`);
  }

  createTask(projectId: string, payload: CreateTaskDto): Observable<Task> {
    return this.http.post<Task>(`${this.base}/${projectId}/tasks`, payload);
  }

  updateTask(projectId: string, taskId: string, payload: Partial<CreateTaskDto>): Observable<Task> {
    return this.http.patch<Task>(`${this.base}/${projectId}/tasks/${taskId}`, payload);
  }

  deleteTask(projectId: string, taskId: string): Observable<any> {
    return this.http.delete(`${this.base}/${projectId}/tasks/${taskId}`);
  }
}