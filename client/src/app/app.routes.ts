import { Routes } from '@angular/router';
import { authGuardFn } from '@auth0/auth0-angular';
import { guestOnlyGuard, rootRedirectGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [rootRedirectGuard],
    pathMatch: 'full',
    children: [],
  },
  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestOnlyGuard],
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: '',
    canActivate: [authGuardFn],
    loadComponent: () =>
      import('./layouts/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'projects',
        canActivate: [authGuardFn],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/projects/project-list/project-list')
                .then(m => m.ProjectList),
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./features/projects/project-form/project-form')
                .then(m => m.ProjectForm),
          },
          {
            path: ':projectId',
            loadComponent: () =>
              import('./features/projects/project-detail/project-detail')
                .then(m => m.ProjectDetail),
          },
          {
            path: ':projectId/edit',
            loadComponent: () =>
              import('./features/projects/project-form/project-form')
                .then(m => m.ProjectForm),
          },
          {
            path: ':projectId/activity',
            loadComponent: () =>
              import('./features/projects/project-activity/project-activity')
                .then(m => m.ProjectActivity),
          },
          {
            path: ':projectId/tasks/new',
            loadComponent: () =>
              import('./features/tasks/task-form/task-form')
                .then((m) => m.TaskForm),
          },
        ],
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notifications').then((m) => m.Notifications),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];