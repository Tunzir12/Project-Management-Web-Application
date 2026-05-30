import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TaskStatusBar } from './task-status-bar';

describe('TaskStatusBar', () => {
  let component: TaskStatusBar;
  let fixture: ComponentFixture<TaskStatusBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskStatusBar],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskStatusBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
