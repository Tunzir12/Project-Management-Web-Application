import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule, DatePipe, NgIf } from '@angular/common';
import { Project } from '../../../models/project.model';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, NgIf],
  templateUrl: './project-detail.html',
})
export class ProjectDetail {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private allProjects = signal<Project[]>([
    {
      id: 'p1',
      name: 'Personal Productivity Planner',
      description:
        'A personal planning project for organizing weekly work, tasks, and reporting flow.',
      type: 'personal',
      status: 'in-progress',
      progress: 45,
      totalTasks: 10,
      completedTasks: 4,
      workedHours: 16,
      plannedHours: 32,
      memberCount: 1,
      createdAt: '2026-05-01T10:00:00.000Z',
      createdBy: 'user123',
    },
    {
      id: 'p2',
      name: 'Collaborative Course Project',
      description:
        'A collaborative project for building the course application with task assignment and activity tracking.',
      type: 'collaborative',
      status: 'in-progress',
      progress: 62,
      totalTasks: 16,
      completedTasks: 10,
      workedHours: 54,
      plannedHours: 80,
      memberCount: 4,
      createdAt: '2026-04-28T12:00:00.000Z',
      createdBy: 'user456',
    },
  ]);

  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  readonly project = computed<Project | undefined>(() =>
    this.allProjects().find((p) => p.id === this.projectId),
  );

  goBack() {
    this.router.navigate(['/projects']);
  }

  editProject() {
    this.router.navigate(['/projects', this.projectId, 'edit']);
  }
}