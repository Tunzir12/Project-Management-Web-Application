import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Project } from '../../../models/project.model';

@Component({
  selector: 'app-project-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './project-card.html',
})

export class ProjectCard {

  @Input({ required: true }) project!: Project;

  get progressWidth(): string {

    const project = this.project;

    if (!project) {
      return '0%';
    }

    const completed = project.completedTasks ?? 0;
    const total = project.totalTasks && project.totalTasks > 0
        ? project.totalTasks
        : 1;

    const progress = (completed / total) * 100;
    const clamped = Math.max(0, Math.min(100, progress));

    return `${clamped}%`;
  }

  get typeLabel(): string {
    return this.project.type === 'collaborative' ? 'Collaborative' : 'Personal';
  }

  get statusClasses(): string {
    switch (this.project.status) {
      case 'completed':
        return 'bg-emerald-100 text-emerald-700';
      case 'archived':
        return 'bg-slate-200 text-slate-700';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-700';
      case 'on-hold':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-sky-100 text-sky-700';
    }
  }
}