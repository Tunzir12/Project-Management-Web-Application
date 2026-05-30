import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DashboardApi, DashboardData } from '../../services/dashboard-api';
import { StatsCard } from '../../shared/components/stats-card/stats-card';
import { TaskStatusBar } from '../../shared/components/task-status-bar/task-status-bar';
import { HoursPieChart } from '../../shared/components/hours-pie-chart/hours-pie-chart';
import { RecentActivityFeed } from '../../shared/components/recent-activity/recent-activity';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    StatsCard,
    TaskStatusBar,
    HoursPieChart,
    RecentActivityFeed,
  ],
  templateUrl: './dashboard.html',
})

export class Dashboard implements OnInit {
  private dashboardApi = inject(DashboardApi);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  data = signal<DashboardData | null>(null);
  loading = signal(true);

  ngOnInit(): void {
    this.dashboardApi.getDashboard().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load dashboard:', err);
        this.loading.set(false);
        this.cdr.detectChanges();
      }
    });
  }

  goToProject(projectId: string): void {
    this.router.navigate(['/projects', projectId]);
  }
}