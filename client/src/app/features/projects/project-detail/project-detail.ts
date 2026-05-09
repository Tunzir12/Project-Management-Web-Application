import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { Project } from '../../../models/project.model';
import { Task, TaskStatus } from '../../../models/task.model';
import { TaskForm } from '../../../features/tasks/task-form/task-form';
import { ProjectMember, ProjectRole } from '../../../models/user.model';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, TaskForm],
  templateUrl: './project-detail.html',
})

export class ProjectDetail {

  private route = inject(ActivatedRoute);
  private router = inject(Router);

  currentUserProjectRole: ProjectRole = 'manager'; // For demo purposes
  private allProjects = signal<Project[]>([
    {
      id: 'p1',
      name: 'Personal Productivity Planner',
      description:
        'A personal planning project for organizing weekly work, tasks, and reporting flow.',
      type: 'personal',
      status: 'in-progress' as any, // adjust to your ProjectStatus union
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
          'A collaborative course project with tasks, worked hours, and weekly reporting.',
      type: 'collaborative',
      status: 'in-progress' as any,
      progress: 62,
      totalTasks: 16,
      completedTasks: 10,
      workedHours: 54,
      plannedHours: 80,
      memberCount: 4,
      createdAt: '2026-04-28T12:00:00.000Z',
      createdBy: 'user456',
      members: [
      {
        id: 'user456',
        email: 'owner@example.com',
        displayName: 'Owner',
        role: 'manager',
      },
      {
        id: 'user789',
        email: 'moderator@example.com',
        displayName: 'Moderator',
        role: 'moderator',
      },
      {
        id: 'user101',
        email: 'member1@example.com',
        displayName: 'Member One',
        role: 'member',
      },
      {
        id: 'user102',
        email: 'member2@example.com',
        displayName: 'Member Two',
        role: 'member',
      },
    ],
    },
  ]);

  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  readonly project = computed<Project | undefined>(() =>
    this.allProjects().find((p) => p.id === this.projectId),
  );

  // Temporary task list for UI; later replace with TasksApi
  tasks = signal<Task[]>([]);

  showTaskForm = signal(false);

  get filteredTasks(): Task[] {
    return this.tasks().filter((t) => t.projectId === this.projectId);
  }

  toggleTaskForm(): void {
    this.showTaskForm.update((current) => !current);
  }

  handleTaskCreated(task: {
    projectId: string;
    title: string;
    description: string;
    endDate: string | null;
    workedHours: number;
    status: TaskStatus;
  }): void {
    const newTask: Task = {
      id: crypto.randomUUID(),
      projectId: task.projectId,
      title: task.title,
      description: task.description,
      createdAt: new Date().toISOString(),
      endDate: task.endDate,
      workedHours: task.workedHours,
      status: task.status,
      assignedMemberId: null,
    };

    this.tasks.update((existing) => [newTask, ...existing]);
  }

  handleTaskCancelled(): void {
    this.showTaskForm.set(false);
  }

  goBack(): void {
      this.router.navigate(['/projects']);
  }

  editProject(): void {
      this.router.navigate(['/projects', this.projectId, 'edit']);
  }
}