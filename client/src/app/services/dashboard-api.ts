import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TaskStatusCounts {
  completed: number;
  started: number;
  pending: number;
  notStarted: number;
}

export interface OngoingProject {
  id: string;
  name: string;
  type: string;
  status: string;
  progress: number;
  totalTasks: number;
  completedTasks: number;
  workedHours: number;
  plannedHours: number | null;
  role: string;
}

export interface RecentActivityItem {
  id: string;
  projectId: string;
  type: string;
  message: string;
  createdAt: string;
  project?: { name: string };
}

export interface MyTask {
  id: string;
  title: string;
  status: string;
  endDate: string | null;
  projectId: string;
  projectName: string;
}

export interface DashboardData {
  personalWorkedHours: number;
  collaborativeWorkedHours: number;
  totalWorkedHours: number;
  activeProjectsCount: number;
  ongoingProjects: OngoingProject[];
  taskStatusCounts: TaskStatusCounts;
  recentActivity: RecentActivityItem[];
  myPendingTasks: MyTask[];
}

@Injectable({ providedIn: 'root' })

export class DashboardApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/dashboard`;

  getDashboard(): Observable<DashboardData> {
    return this.http.get<DashboardData>(this.base);
  }
}