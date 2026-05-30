import { Component, Input, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { RecentActivityItem } from '../../../services/dashboard-api';

@Component({
  selector: 'app-recent-activity-feed',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './recent-activity.html',
})

export class RecentActivityFeed {
  @Input() items: RecentActivityItem[] = [];

  private router = inject(Router);

  goToActivity(projectId: string): void {
    this.router.navigate(['/projects', projectId, 'activity']);
  }

  getTypeColor(type: string): string {
    const map: Record<string, string> = {
      'task.completed': 'bg-emerald-500',
      'task.created': 'bg-sky-500',
      'task.assigned': 'bg-violet-500',
      'task.status_changed': 'bg-amber-400',
      'hours.logged': 'bg-blue-400',
      'member.added': 'bg-pink-400',
      'report.generated': 'bg-orange-400',
      'comment.added': 'bg-slate-400',
      'project.created': 'bg-teal-500',
    }
    return map[type] ?? 'bg-slate-300';
  }
}