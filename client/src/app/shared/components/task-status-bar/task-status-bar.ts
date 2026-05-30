import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskStatusCounts } from '../../../services/dashboard-api';

@Component({
  selector: 'app-task-status-bar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-status-bar.html',
})

export class TaskStatusBar {
  @Input() counts: TaskStatusCounts = {
    completed: 0,
    started: 0,
    pending: 0,
    notStarted: 0,
  };

  tooltip: { label: string; count: number; pct: number; color: string } | null = null;
  tooltipX = 0;
  tooltipY = 0;

  get total(): number {
    return this.counts.completed + this.counts.started +
      this.counts.pending + this.counts.notStarted;
  }

  pct(value: number): number {
    if (this.total === 0) return 0;
    return Math.round((value / this.total) * 100);
  }

  showTooltip(event: MouseEvent, label: string, count: number, color: string): void {
    this.tooltip = { label, count, pct: this.pct(count), color };
    this.tooltipX = event.clientX + 12;
    this.tooltipY = event.clientY - 36;
  }

  moveTooltip(event: MouseEvent): void {
    this.tooltipX = event.clientX + 12;
    this.tooltipY = event.clientY - 36;
  }

  hideTooltip(): void {
    this.tooltip = null;
  }
}