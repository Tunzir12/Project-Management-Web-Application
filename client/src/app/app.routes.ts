import { Routes } from '@angular/router';
import { AuthGuard } from '@auth0/auth0-angular';
import { guestOnlyGuard, rootRedirectGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  { path: '',
    canActivate: [rootRedirectGuard],
    children: []
  },
  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./features/auth/login/login').then(m => m.Login)
  },
  {
    path: 'register',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./features/auth/register/register').then(m => m.Register)
  },
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard)
  },

  {
    path: 'projects',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./features/projects/projects').then(m => m.Projects)
  },
  

  { path: '**', redirectTo: 'login' }
];