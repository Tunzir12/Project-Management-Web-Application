import { Routes } from '@angular/router';
import { Dashboard } from './dashboard';
import { Projects } from '../projects/projects';


export const DASHBOARD_ROUTES: Routes = [
  { path: 'dashboard', component: Dashboard },
  { path: 'projects', component: Projects },
];