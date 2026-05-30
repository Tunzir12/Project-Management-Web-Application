import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions, ArcElement, Legend, Tooltip, DoughnutController, Chart } from 'chart.js';

Chart.register(ArcElement, DoughnutController, Tooltip, Legend);

@Component({
  selector: 'app-hours-pie-chart',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './hours-pie-chart.html',
})

export class HoursPieChart implements OnChanges {
  @Input() personalHours: number = 0;
  @Input() collaborativeHours: number = 0;

  chartData: ChartData<'doughnut'> = {
    labels: ['Collaborative', 'Personal'],
    datasets: [{
      data: [0, 0],
      backgroundColor: ['#534AB7', '#1D9E75'],
      borderWidth: 0,
      hoverOffset: 4,
    }]
  };

  chartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    cutout: '70%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.raw}h`
        }
      }
    }
  };

  ngOnChanges(): void {
    this.chartData = {
      ...this.chartData,
      datasets: [{
        ...this.chartData.datasets[0],
        data: [this.collaborativeHours, this.personalHours],
      }]
    };
  }
}