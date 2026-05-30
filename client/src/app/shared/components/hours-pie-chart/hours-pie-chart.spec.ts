import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HoursPieChart } from './hours-pie-chart';

describe('HoursPieChart', () => {
  let component: HoursPieChart;
  let fixture: ComponentFixture<HoursPieChart>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HoursPieChart],
    }).compileComponents();

    fixture = TestBed.createComponent(HoursPieChart);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
