import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProjectApi } from '../../../services/project-api';
import { ProjectStatus } from '../../../models/project.model';
import { AuthService } from '../../../core/services/auth';
import { ProjectRole } from '../../../models/user.model';
import { filter } from 'rxjs/internal/operators/filter';
import { take } from 'rxjs/internal/operators/take';

interface ProjectMemberView {
  userId: string;
  email: string;
  displayName: string;
  role: ProjectRole;
}

@Component({
  selector: 'app-project-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './project-edit.html',
})

export class ProjectEdit implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private projectApi = inject(ProjectApi);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  loading = signal(true);
  submitting = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);
  isManager = signal(false);
  members = signal<ProjectMemberView[]>([]);

  // Add member form
  showAddMember = signal(false);
  newMemberEmail = signal('');
  newMemberRole = signal<ProjectRole>('member');
  addMemberError = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
    status: ['not-started' as ProjectStatus, Validators.required],
    plannedHours: [null as number | null],
  });

  get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    this.authService.user$.pipe(
      filter(user => !!user),
      take(1)
    ).subscribe(user => {
      this.authService.currentUserId.set(user?.sub ?? null);
      this.loadProject();
    });
  }

private loadProject(): void {
  this.projectApi.getById(this.projectId).subscribe({
    next: (project) => {
      const currentUserId = this.authService.currentUserId();
      const membership = (project.members as any[])?.find(
        m => m.userId === currentUserId
      );

      if (!membership || membership.role === 'member') {
        this.router.navigate(['/projects', this.projectId]);
        return;
      }

      this.isManager.set(membership.role === 'manager');

      const memberList = (project.members as any[]).map(m => ({
        userId: m.userId,
        email: m.user?.email ?? '',
        displayName: m.user?.displayName ?? m.user?.email ?? 'Unknown',
        role: m.role as ProjectRole,
      }));
      this.members.set(memberList);

      this.form.patchValue({
        name: project.name,
        description: project.description,
        status: project.status,
        plannedHours: project.plannedHours ?? null,
      });

      this.loading.set(false);
      this.cdr.detectChanges();
    },
    error: () => {
      this.error.set('Could not load project.');
      this.loading.set(false);
      this.cdr.detectChanges();
    }
  });
}

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.success.set(null);
    this.error.set(null);
    const raw = this.form.getRawValue();

    this.projectApi.update(this.projectId, {
      name: raw.name.trim(),
      description: raw.description.trim(),
      status: raw.status,
      plannedHours: raw.plannedHours,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.success.set('Project updated successfully.');
        this.cdr.detectChanges();
      },
      error: () => {
        this.submitting.set(false);
        this.error.set('Could not save changes. Please try again.');
        this.cdr.detectChanges();
      }
    });
  }

  changeRole(userId: string, role: string): void {
    this.projectApi.updateMemberRole(this.projectId, userId, role).subscribe({
      next: () => {
        this.members.update(list =>
          list.map(m => m.userId === userId ? { ...m, role: role as ProjectRole } : m)
        );
        this.cdr.detectChanges();
      },
      error: () => this.error.set('Could not update role.')
    });
  }

  removeMember(userId: string): void {
    this.projectApi.removeMember(this.projectId, userId).subscribe({
      next: () => {
        this.members.update(list => list.filter(m => m.userId !== userId));
        this.cdr.detectChanges();
      },
      error: () => this.error.set('Could not remove member.')
    });
  }

  addMember(): void {
    const email = this.newMemberEmail().trim().toLowerCase();
    const role = this.newMemberRole();
    if (!email) return;

    this.addMemberError.set(null);

    this.projectApi.addMember(this.projectId, email, role).subscribe({
      next: () => {
        // Reload project to get updated members
        this.projectApi.getById(this.projectId).subscribe({
          next: (project) => {
            const memberList = (project.members as any[]).map(m => ({
              userId: m.userId,
              email: m.user?.email ?? '',
              displayName: m.user?.displayName ?? m.user?.email ?? 'Unknown',
              role: m.role as ProjectRole,
            }));
            this.members.set(memberList);
            this.newMemberEmail.set('');
            this.newMemberRole.set('member');
            this.showAddMember.set(false);
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => {
        this.addMemberError.set(
          err.error?.error ?? 'Could not add member. Make sure they have registered first.'
        );
        this.cdr.detectChanges();
      }
    });
  }
}