import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProjectStatus, ProjectType } from '../../../models/project.model';
import { ProjectRole, ProjectMember } from '../../../models/user.model';
import { ProjectApi, CreateProjectDto } from '../../../services/project-api';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './project-form.html',
})

export class ProjectForm {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private projectApi = inject(ProjectApi);
   submitting = signal(false);

// Main project form
  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
    type: ['personal' as ProjectType, Validators.required],
    plannedHours: [null as number | null],
    status: ['not-started' as ProjectStatus, Validators.required],
  });


// Collaborative project members (frontend-only for now)
membersDraft = signal<ProjectMember[]>([]);

memberEmail = this.fb.nonNullable.control('', [
  Validators.required,
  Validators.email,
]);

memberRole = this.fb.nonNullable.control<ProjectRole>('member');

  get f() {
    return this.form.controls;
  }

  get isCollaborative(): boolean {
    return this.form.controls.type.value === 'collaborative';
  }

   onTypeChange(): void {
    // Clear members when switching to personal
    if (!this.isCollaborative) {
      this.membersDraft.set([]);
    }
  }

  addMember(): void {
  if (this.memberEmail.invalid || this.memberRole.invalid) {
    this.memberEmail.markAsTouched();
    return;
  }

  const email = this.memberEmail.value.trim().toLowerCase();
  const role = this.memberRole.value;

  if (!email) return;

  const current = this.membersDraft();

  // avoid duplicates by email
  if (current.some((m) => m.email.toLowerCase() === email)) {
    // optional: simple console warning or later set an error signal
    console.warn('Member with this email already added');
    return;
  }

  const newMember: ProjectMember = {
    id: `temp-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    email,
    displayName: email, // later replace with real displayName from backend
    role,
  };

  this.membersDraft.update((list) => [...list, newMember]);
  this.memberEmail.reset('');
  this.memberRole.setValue('member');
}

removeMember(member: ProjectMember): void {
  this.membersDraft.update((list) => list.filter((m) => m.id !== member.id));
}

onSubmit(): void {
  if (this.form.invalid || this.submitting()) {
    this.form.markAllAsTouched();
    return;
  }

  this.submitting.set(true);

  const raw = this.form.getRawValue();

  const payload: CreateProjectDto = {
    name: raw.name.trim(),
    description: raw.description.trim(),
    type: raw.type,
    plannedHours: raw.plannedHours,
    status: raw.status,
    members: raw.type === 'collaborative' ? this.membersDraft().map(m => ({
      email: m.email,
      role: m.role,
    })) : [],
  };

  this.projectApi.create(payload).subscribe({
    next: () => {
      this.submitting.set(false);
      this.router.navigate(['/projects']);
    },
    error: () => {
      this.submitting.set(false);
    }
  });
}
}