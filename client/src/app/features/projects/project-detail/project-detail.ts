import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { Project, ProjectStatus } from '../../../models/project.model';
import { Task, TaskStatus } from '../../../models/task.model';
import { TaskForm } from '../../../features/tasks/task-form/task-form';
import { TaskView } from '../../tasks/task-view/task-view';
import { ProjectRole, ProjectMember } from '../../../models/user.model';
import { ProjectApi } from '../../../services/project-api';
import { TaskApi, CreateTaskDto } from '../../../services/task-api';
import { AuthService } from '../../../core/services/auth';

import { filter, take } from 'rxjs/operators';
import { printReport } from '../../../shared/utils/print';
import { PusherService } from '../../../core/services/pusher-service';

interface TaskEditDraft {
  title: string;
  description: string;
  status: TaskStatus;
  workedHours: number;
  endDate: string | null;
  assignedMemberId: string | null;
}

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, TaskForm, TaskView],
  templateUrl: './project-detail.html',
})

export class ProjectDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private projectApi = inject(ProjectApi);
  private taskApi = inject(TaskApi);
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);
  private pusherService = inject(PusherService);
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  project = signal<Project | null>(null);
  tasks = signal<Task[]>([]);
  reports = signal<any[]>([]);
  selectedReport = signal<any | null>(null);

  loading = signal(true);
  currentUserProjectRole: ProjectRole = 'manager';

  showTaskForm = signal(false);
  showAddMemberForm = signal(false);
  newMemberEmail = signal('');
  newMemberRole = signal('member');
  updatingStatus = signal(false);
  deletingProject = signal(false);

  showReportModal = signal(false);
  generatingReports = signal(false);

  readonly projectStatuses: { value: ProjectStatus; label: string }[] = [
    { value: 'not-started', label: 'Not started' },
    { value: 'in-progress', label: 'In progress' },
    { value: 'on-hold', label: 'On hold' },
    { value: 'completed', label: 'Completed' },
    { value: 'archived', label: 'Archived' },
  ];

  ngOnInit(): void {
    this.authService.user$.pipe(
      filter(user => !!user),
      take(1)
    ).subscribe(user => {
      this.authService.currentUserId.set(user?.sub ?? null);
      this.loadProject();
      //pusher service needs to be initialized after we have the user ID for real-time updates
      const channel = this.pusherService.subscribeToProject(this.projectId);

      const taskEvents = ['task.created', 'task.status_changed', 'hours.logged', 'task.assigned'];

      taskEvents.forEach(event => {
        channel.bind(event, (pusherData: any) => {
          // Don't reload if current user triggered it (already updated optimistically)
          if (pusherData.createdBy === this.authService.currentUserId()) return;

          this.taskApi.getTasks(this.projectId).subscribe({
            next: (data) => {
              this.tasks.set(data);
              this.projectApi.getById(this.projectId).subscribe(project => {
                this.project.set(project);
                this.cdr.detectChanges();
              });
            }
          });
        });
      });
    });

    this.taskApi.getTasks(this.projectId).subscribe({
      next: (data) => {
        this.tasks.set(data);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load tasks:', err)
    });
  }

  private loadProject(): void {
    this.projectApi.getById(this.projectId).subscribe({
      next: (data) => {
        this.project.set(data);
        const currentUserId = this.authService.currentUserId();
        console.log('currentUserId:', currentUserId);
        const membership = (data.members as any[])?.find(
          m => m.userId === currentUserId
        );
        if (membership) {
          this.currentUserProjectRole = membership.role;
        }
        this.loading.set(false);
        this.loadReports();
        this.cdr.detectChanges();
      },
      error: () => {
        this.project.set(null);
        this.loading.set(false);
        this.cdr.detectChanges();
      }
    });
  }

  get filteredTasks(): Task[] {
    return this.tasks();
  }

  get totalTasksCount(): number {
    return this.tasks().length;
  }

  get completedTasksCount(): number {
    return this.tasks().filter(t => t.status === 'completed').length;
  }

  get canManageMembers(): boolean {
    return this.currentUserProjectRole === 'manager' ||
      this.currentUserProjectRole === 'moderator';
  }

  get canManageTasks(): boolean {
    return this.currentUserProjectRole === 'manager' ||
      this.currentUserProjectRole === 'moderator';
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

  updateProjectStatus(status: ProjectStatus): void {
    if (!this.canManageMembers) return;

    this.updatingStatus.set(true);

    this.projectApi.update(this.projectId, { status }).subscribe({
      next: (updated) => {
        this.project.update(p => p ? { ...p, status: updated.status } : p);
        this.updatingStatus.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to update status:', err);
        this.updatingStatus.set(false);
      }
    });
  }

  handleTaskSaved(event: { taskId: string; draft: TaskEditDraft }): void {
    const patch: Partial<TaskEditDraft> = {
      description: event.draft.description,
      status: event.draft.status,
      workedHours: event.draft.workedHours,
    };

    if (this.canManageTasks) {
      patch.title = event.draft.title;
      patch.endDate = event.draft.endDate;
      patch.assignedMemberId = event.draft.assignedMemberId;
    }

    this.taskApi.updateTask(this.projectId, event.taskId, patch).subscribe({
      next: (updated) => {
        this.tasks.update(existing =>
          existing.map(t => t.id === event.taskId ? updated : t)
        );
        this.projectApi.getById(this.projectId).subscribe(project => {
          this.project.set(project);
          this.cdr.detectChanges();
        });
      },
      error: (err) => console.error('Failed to update task:', err)
    });
  }

  deleteTask(taskId: string): void {
    this.taskApi.deleteTask(this.projectId, taskId).subscribe({
      next: () => {
        this.tasks.update(existing => existing.filter(t => t.id !== taskId));
        this.projectApi.getById(this.projectId).subscribe(project => {
          this.project.set(project);
          this.showTaskForm.set(false);
          this.cdr.detectChanges();
        });
      },
      error: (err) => console.error('Failed to delete task:', err)
    });
  }

  toggleTaskForm(): void {
    this.showTaskForm.update((v) => !v);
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
      endDate: task.endDate,
      workedHours: task.workedHours,
      status: task.status,
      assignedMemberId: task.assignedMemberId || null,
    };

    this.taskApi.createTask(this.projectId, payload).subscribe({
      next: (newTask) => {
        this.tasks.update((existing) => [newTask, ...existing]);
        this.projectApi.getById(this.projectId).subscribe(project => {
          this.project.set(project);
          this.showTaskForm.set(false);
          this.cdr.detectChanges();
        });
      },
      error: (err) => console.error('Failed to create task:', err)
    });
  }

  handleTaskCancelled(): void {
    this.showTaskForm.set(false);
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
      error: (err) => {console.error('Failed to add member:', err)
        window.confirm(
        'The member must have an account and be registered in the system to be added. Please ask them to sign up first.'
      );
      }
    });
  }

  updateMemberRole(memberId: string, role: string): void {
    if (!this.canManageMembers) return;

    this.projectApi.updateMemberRole(this.projectId, memberId, role).subscribe({
      next: () => {
        this.projectApi.getById(this.projectId).subscribe({
          next: (data) => {
            this.project.set(data);
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => console.error('Failed to update member role:', err)
    });
  }

  removeMember(memberId: string): void {
    if (!this.canManageMembers) return;

    const confirmed = window.confirm('Remove this member from the project?');
    if (!confirmed) return;

    this.projectApi.removeMember(this.projectId, memberId).subscribe({
      next: () => {
        this.projectApi.getById(this.projectId).subscribe({
          next: (data) => {
            this.project.set(data);
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => console.error('Failed to remove member:', err)
    });
  }

  get canDeleteProject(): boolean {
    return this.currentUserProjectRole === 'manager';
  }

  deleteProject(): void {
    if (!this.project() || !this.canDeleteProject) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete this project? This action cannot be undone.'
    );
    if (!confirmed) return;

    this.deletingProject.set(true);
    this.projectApi.deleteProject(this.projectId).subscribe({
      next: () => {
        this.deletingProject.set(false);
        this.router.navigate(['/projects']);
      },
      error: (err) => {
        console.error('Failed to delete project:', err);
        this.deletingProject.set(false);
        this.cdr.detectChanges();
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/projects']);
  }

  editProject(): void {
    this.router.navigate(['/projects', this.projectId, 'edit']);
  }

  goToActivity(): void {
    this.router.navigate(['/projects', this.projectId, 'activity']);
  }

  loadReports(): void {
    this.projectApi.getReports(this.projectId).subscribe({
      next: (data) => {
        this.reports.set(data);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load reports:', err)
    });
  }

  generateReports(): void {
    const project = this.project();
    if (!project) return;

    const createdAt = new Date(project.createdAt);
    const now = new Date();
    const daysSinceCreation = Math.floor(
      (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceCreation < 7) {
      alert('This project must be at least 7 days old to generate a report.');
      return;
    }

    this.generatingReports.set(true);
    this.projectApi.generateReports(this.projectId).subscribe({
      next: (data) => {
        this.reports.set(data);
        this.generatingReports.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to generate reports:', err);
        this.generatingReports.set(false);
        this.cdr.detectChanges();
      }
    });
  }

  openReport(report: any): void {
    this.selectedReport.set(report);
    this.showReportModal.set(true);
    this.cdr.detectChanges();
  }

  closeReport(): void {
    this.showReportModal.set(false);
    this.selectedReport.set(null);
  }

  printReport(): void {
    const report = this.selectedReport();
    if (!report) return;
    printReport(report);
  }
  
}
