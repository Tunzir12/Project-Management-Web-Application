import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Project, ProjectStatus, ProjectType } from '../../../models/project.model';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgIf],
  templateUrl: './project-form.html',
})
export class ProjectForm {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // In real app, load via service; for now reuse mock data shape.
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

  readonly projectId = this.route.snapshot.paramMap.get('projectId');
  readonly isEditMode = !!this.projectId;

  readonly project = computed<Project | undefined>(() =>
    this.allProjects().find((p) => p.id === this.projectId),
  );

  readonly projectTypes: ProjectType[] = ['personal', 'collaborative'];
  readonly projectStatuses: ProjectStatus[] = [
    'not-started',
    'in-progress',
    'completed',
    'on-hold',
    'archived',
  ];

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.maxLength(500)]],
    type: ['personal' as ProjectType, Validators.required],
    status: ['not-started' as ProjectStatus, Validators.required],
    totalTasks: [0, [Validators.required, Validators.min(0)]],
    completedTasks: [0, [Validators.min(0)]],
    plannedHours: [0, [Validators.min(0)]],
    workedHours: [0, [Validators.min(0)]],
    memberCount: [1, [Validators.min(1)]],
  });

  constructor() {
    if (this.isEditMode && this.project()) {
      const p = this.project()!;
      this.form.patchValue({
        name: p.name,
        description: p.description,
        type: p.type,
        status: p.status,
        totalTasks: p.totalTasks,
        completedTasks: p.completedTasks ?? 0,
        plannedHours: p.plannedHours ?? 0,
        workedHours: p.workedHours ?? 0,
        memberCount: p.memberCount ?? 1,
      });
    }
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.value;

    if (this.isEditMode) {
      // later: call projectService.update(this.projectId!, value)
      console.log('Update project', this.projectId, value);
    } else {
      // later: call projectService.create(value)
      console.log('Create project', value);
    }

    this.router.navigate(['/projects']);
  }

  onCancel() {
    if (this.isEditMode && this.projectId) {
      this.router.navigate(['/projects', this.projectId]);
    } else {
      this.router.navigate(['/projects']);
    }
  }
}