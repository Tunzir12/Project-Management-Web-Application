import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectActivity } from './project-activity';

describe('ProjectActivity', () => {
  let component: ProjectActivity;
  let fixture: ComponentFixture<ProjectActivity>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectActivity],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectActivity);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
