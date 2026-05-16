import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProjectApi } from '../../../services/project-api';
import { ProjectStatus } from '../../../models/project.model';
import { AuthService } from '../../../core/services/auth';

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
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);

  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  loading = signal(true);
  submitting = signal(false);
  error = signal<string | null>(null);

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
    const raw = this.form.getRawValue();

    this.projectApi.update(this.projectId, {
      name: raw.name.trim(),
      description: raw.description.trim(),
      status: raw.status,
      plannedHours: raw.plannedHours,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/projects', this.projectId]);
      },
      error: () => {
        this.submitting.set(false);
        this.error.set('Could not save changes. Please try again.');
        this.cdr.detectChanges();
      }
    });
  }
}