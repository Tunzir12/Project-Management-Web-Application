import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProjectCard } from '../../../shared/components/project-card/project-card';
import { Project } from '../../../models/project.model';

@Component({
  selector: 'app-projects-list',
  standalone: true,
  imports: [RouterLink, DatePipe, ProjectCard],
  templateUrl: './project-list.html',
})
export class ProjectList {
  readonly today = new Date();

  projects: Project[] = [
    {
      id: 'p1',
      name: 'Personal Productivity Planner',
      description: 'A personal planning project for organizing weekly work, tasks, and reporting flow.',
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
      description: 'A collaborative project for building the course application with task assignment and activity tracking.',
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
  ];

  get hasProjects(): boolean {
    return this.projects.length > 0;
  }
}