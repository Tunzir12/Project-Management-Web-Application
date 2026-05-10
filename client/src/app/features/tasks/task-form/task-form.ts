import { Component, EventEmitter, Output, Input, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule,Validators} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TaskStatus } from '../../../models/task.model';
import { ProjectMember, ProjectRole } from '../../../models/user.model';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-form.html',
})

export class TaskForm {
  @Input() projectId!: string;
  @Input() members: ProjectMember[] = [];
  @Input() currentRole: ProjectRole = 'member';

  @Output() cancelled = new EventEmitter<void>();
  @Output() submitted = new EventEmitter<{
    projectId: string;
    title: string;
    description: string;
    endDate: string | null;
    workedHours: number;
    status: TaskStatus;
    assignedMemberId: string | null;
  }>();

  private fb = inject(FormBuilder);

  submitting = false;

  form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: ['',],
    endDate: ['' as string | ''],
    workedHours: [0, [Validators.min(0)]],
    status: ['not started' as TaskStatus, Validators.required],
    assignedMemberId: ['' as string | ''],
  });

  get f() {
    return this.form.controls;
  }

  get isManager(): boolean {
    return this.currentRole === 'manager';
  }

  get isModerator(): boolean {
    return this.currentRole === 'moderator';
  }

  get isMemberOnly(): boolean {
    return this.currentRole === 'member';
  }

  get canEditTaskFields(): boolean {
    // managers and moderators can edit full task fields
    return this.isManager || this.isModerator;
  }

  get canAssignMembers(): boolean {
    // managers and moderators can assign members to tasks
    return this.isManager || this.isModerator;
  }

  get canLogHoursAndStatus(): boolean {
    // everyone can change hours/status; members are limited to this
    return true;
  }

  onCancel(): void {
    this.form.reset({
      title: '',
      description: '',
      endDate: '',
      workedHours: 0,
      status: 'not started',
      assignedMemberId: '',
    });
    this.cancelled.emit();
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;

    const raw = this.form.getRawValue();
    const payload = {
      projectId: this.projectId,
      title: raw.title.trim(),
      description: raw.description.trim(),
      endDate: raw.endDate || null,
      workedHours: raw.workedHours ?? 0,
      status: raw.status,
      assignedMemberId: raw.assignedMemberId || null,
    };

    this.submitted.emit(payload);
    this.submitting = false;
    this.onCancel();
  }
}