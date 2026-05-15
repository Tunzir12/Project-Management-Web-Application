import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { Project } from '../../../models/project.model';
import { Task, TaskStatus } from '../../../models/task.model';
import { TaskForm } from '../../../features/tasks/task-form/task-form';
import { ProjectRole, ProjectMember } from '../../../models/user.model';
import { ProjectApi } from '../../../services/project-api';
import { TaskApi, CreateTaskDto } from '../../../services/task-api';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, TaskForm],
  templateUrl: './project-detail.html',
})

export class ProjectDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private projectApi = inject(ProjectApi);
  private taskApi = inject(TaskApi);
  private cdr = inject(ChangeDetectorRef);

  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  project = signal<Project | null>(null);
  tasks = signal<Task[]>([]);
  loading = signal(true);
  currentUserProjectRole: ProjectRole = 'manager';

  showTaskForm = signal(false);
  showAddMemberForm = signal(false);
  newMemberEmail = signal('');
  newMemberRole = signal<ProjectRole>('member');

  ngOnInit(): void {
    this.projectApi.getById(this.projectId).subscribe({
      next: (data) => {
        this.project.set(data);
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: () => {
        this.project.set(null);
        this.loading.set(false);
        this.cdr.detectChanges();
      }
    });

    this.taskApi.getTasks(this.projectId).subscribe({
      next: (data) => {
        this.tasks.set(data);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load tasks:', err)
    });
  }

  get filteredTasks(): Task[] {
    return this.tasks();
  }

  get projectMembers(): ProjectMember[] {
    const p = this.project();
    if (!p?.members) return [];

    return (p.members as any[]).map(m => ({
      id: m.userId,
      email: m.user?.email ?? '',
      displayName: m.user?.displayName ?? m.user?.email ?? 'Unknown',
      role: m.role,
    }));
  }

  get canManageMembers(): boolean {
    return (
      this.currentUserProjectRole === 'manager' ||
      this.currentUserProjectRole === 'moderator'
    );
  }

  toggleTaskForm(): void {
    this.showTaskForm.update((v) => !v);
  }

  toggleAddMemberForm(): void {
    if (!this.canManageMembers) return;
    this.showAddMemberForm.update((v) => !v);
  }

  addMemberToProject(): void {
    if (!this.canManageMembers) return;

    const email = this.newMemberEmail().trim().toLowerCase();
    const role = this.newMemberRole();
    if (!email) return;

    this.projectApi.addMember(this.projectId, email, role).subscribe({
      next: () => {
        this.projectApi.getById(this.projectId).subscribe({
          next: (data) => {
            this.project.set(data);
            this.cdr.detectChanges();
          }
        });
        this.newMemberEmail.set('');
        this.newMemberRole.set('member');
        this.showAddMemberForm.set(false);
      },
      error: (err) => console.error('Failed to add member:', err)
    });
  }

  handleTaskCreated(task: {
    projectId: string;
    title: string;
    description: string;
    endDate: string | null;
    workedHours: number;
    status: TaskStatus;
    assignedMemberId: string | null;
  }): void {
    const payload: CreateTaskDto = {
      title: task.title,
      description: task.description,
      endDate: task.endDate ?? null,
      workedHours: task.workedHours,
      status: task.status,
      assignedMemberId: task.assignedMemberId || null,
    };

    this.taskApi.createTask(this.projectId, payload).subscribe({
      next: (newTask) => {
        this.tasks.update((existing) => [newTask, ...existing]);
        this.showTaskForm.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to create task:', err)
    });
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