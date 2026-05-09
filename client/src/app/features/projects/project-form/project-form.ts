import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProjectStatus, ProjectType } from '../../../models/project.model';
import { TaskStatus } from '../../../models/task.model';

// Defining a type for new task drafts created via the form, as no projectid or task id has been assigned yet.
interface NewTaskDraft {
  title: string;
  description: string;
  endDate: string | null;
  workedHours: number;
  status: TaskStatus;
}

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './project-form.html',
})

export class ProjectForm {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

   submitting = signal(false);

// Main project form
  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
    type: ['personal' as ProjectType, Validators.required],
    plannedHours: [null as number | null],
    status: ['not-started' as ProjectStatus, Validators.required],
  });

  // Single task input row
  taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    endDate: ['' as string | ''],
    workedHours: [0, [Validators.min(0)]],
    status: ['not started' as TaskStatus, Validators.required],
  });

  // Local list of tasks being added for this new project
  tasks = signal<NewTaskDraft[]>([]);

  get f() {
    return this.form.controls;
  }

  get tf() {
    return this.taskForm.controls;
  }

  get isCollaborative(): boolean {
    return this.form.controls.type.value === 'collaborative';
  }

  onTypeChange(): void {
    // later you can add validation specific to collaborative projects if needed
  }

  addTaskFromForm(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const raw = this.taskForm.getRawValue();

    const newTask: NewTaskDraft = {
      title: raw.title.trim(),
      description: raw.description.trim(),
      endDate: raw.endDate || null,
      workedHours: raw.workedHours ?? 0,
      status: raw.status,
    };

    this.tasks.update((current) => [newTask, ...current]);

    // reset task row
    this.taskForm.reset({
      title: '',
      description: '',
      endDate: '',
      workedHours: 0,
      status: 'not started' as TaskStatus,
    });
  }

  removeTask(index: number): void {
    this.tasks.update((current) => current.filter((_, i) => i !== index));
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);

    const raw = this.form.getRawValue();
    const nowIso = new Date().toISOString();

    const projectPayload = {
      name: raw.name.trim(),
      description: raw.description.trim(),
      type: raw.type,
      plannedHours: raw.plannedHours,
      status: raw.status,
      // backend will set id, createdAt, createdBy, progress, etc.
    };

    const tasksPayload = this.tasks().map((t) => ({
      title: t.title,
      description: t.description,
      endDate: t.endDate,
      workedHours: t.workedHours,
      status: t.status,
    }));

    const payload = {
      project: projectPayload,
      tasks: tasksPayload,
    };

    console.log('Create project with tasks:', payload);

    setTimeout(() => {
      this.submitting.set(false);
      this.router.navigate(['/projects']);
    }, 700);
  }
}