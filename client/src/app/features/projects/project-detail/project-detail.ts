import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsyncPipe, DatePipe,} from '@angular/common';
import { Project } from '../../../models/project.model';
// Later you'll import ProjectsApi to load real data.

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './project-detail.html',
})
export class ProjectDetail {
  private route = inject(ActivatedRoute);

  readonly projectId = this.route.snapshot.paramMap.get('projectId');

  // Temporary mock; replace with ProjectsApi.getProjectById(projectId)
  project: Project | null = this.projectId
    ? ({
        id: this.projectId,
      name: 'Collaborative Course Project',
      description:
          'A collaborative course project with tasks, worked hours, and weekly reporting.',
      type: 'collaborative',
        status: 'on-hold',
      progress: 62,
      totalTasks: 16,
      completedTasks: 10,
      workedHours: 54,
      plannedHours: 80,
      memberCount: 4,
      createdAt: '2026-04-28T12:00:00.000Z',
      createdBy: 'user456',
      } as Project)
    : null;

  get typeLabel(): string {
    return this.project?.type === 'collaborative' ? 'Collaborative' : 'Personal';
  }
}