import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stats-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stats-card.html',
})

export class StatsCard {
  @Input() label: string = '';
  @Input() value: string | number = '';
  @Input() subtitle: string = '';
  @Input() color: 'purple' | 'green' | 'blue' | 'amber' = 'purple';

  get colorClass(): string {
    const map = {
      purple: 'text-violet-600',
      green: 'text-emerald-600',
      blue: 'text-sky-600',
      amber: 'text-amber-600',
    }
    return map[this.color];
  }

  get bgClass(): string {
    const map = {
      purple: 'bg-violet-50',
      green: 'bg-emerald-50',
      blue: 'bg-sky-50',
      amber: 'bg-amber-50',
    }
    return map[this.color];
  }
}