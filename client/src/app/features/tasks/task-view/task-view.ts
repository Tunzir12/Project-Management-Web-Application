import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, DatePipe } from '@angular/common';
import { Task, TaskStatus } from '../../../models/task.model';
import { ProjectMember } from '../../../models/user.model';

@Component({
  selector: 'app-task-view',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  templateUrl: './task-view.html',
})
export class TaskView implements OnChanges {
  @Input({ required: true }) task!: Task;
  @Input() canManage = false;
  @Input() members: ProjectMember[] = [];

  @Output() saved = new EventEmitter<{
    taskId: string;
    draft: {
      title: string;
      description: string;
      status: TaskStatus;
      workedHours: number;
      endDate: string | null;
      assignedMemberId: string | null;
    };
  }>();

  @Output() deleted = new EventEmitter<string>();

  private fb = inject(FormBuilder);

  isEditing = false;
  submitting = false;

  form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    endDate: [''],
    workedHours: [0, [Validators.min(0)]],
    status: ['not started' as TaskStatus, Validators.required],
    assignedMemberId: [''],
  });

  get f() {
    return this.form.controls;
  }

  get assignedMemberName(): string {
    if (!this.task.assignedMemberId) return 'Not assigned';
    const match = this.members.find(m => m.id === this.task.assignedMemberId);
    return match?.displayName ?? 'Not assigned';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['canManage']) {
      this.applyRoleRestrictions();
    }
  }

  private applyRoleRestrictions(): void {
    if (!this.canManage) {
      this.form.get('title')?.disable();
      this.form.get('endDate')?.disable();
      this.form.get('assignedMemberId')?.disable();
    } else {
      this.form.get('title')?.enable();
      this.form.get('endDate')?.enable();
      this.form.get('assignedMemberId')?.enable();
    }
  }

  startEdit(): void {
    this.form.patchValue({
      title: this.task.title,
      description: this.task.description ?? '',
      endDate: this.task.endDate ?? '',
      workedHours: this.task.workedHours ?? 0,
      status: this.task.status,
      assignedMemberId: this.task.assignedMemberId ?? '',
    });

    this.applyRoleRestrictions();
    this.isEditing = true;
  }

  cancelEdit(): void {
    this.form.reset();
    this.isEditing = false;
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    const raw = this.form.getRawValue();

    this.saved.emit({
      taskId: this.task.id,
      draft: {
        title: raw.title.trim(),
        description: raw.description.trim(),
        endDate: raw.endDate || null,
        workedHours: raw.workedHours ?? 0,
        status: raw.status,
        assignedMemberId: raw.assignedMemberId || null,
      },
    });

    this.submitting = false;
    this.isEditing = false;
  }

  onDelete(): void {
    this.deleted.emit(this.task.id);
  }
}