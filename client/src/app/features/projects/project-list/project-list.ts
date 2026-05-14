import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProjectCard } from '../../../shared/components/project-card/project-card';
import { Project } from '../../../models/project.model';
import { ProjectApi } from '../../../services/project-api';

@Component({
  selector: 'app-projects-list',
  standalone: true,
  imports: [RouterLink, ProjectCard],
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  private projectApi = inject(ProjectApi);
  private cdr = inject(ChangeDetectorRef);

  projects = signal<Project[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.projectApi.getAll().subscribe({
      next: (data) => {
        this.projects.set(data);
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: () => {
        this.error.set('Could not load projects. Please try again.');
        this.loading.set(false);
        this.cdr.detectChanges();
      }
    });
  }

  get hasProjects(): boolean {
    return this.projects().length > 0;
  }
}