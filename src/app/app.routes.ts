import { Routes } from '@angular/router';
import { mockSessionGuard } from './core/auth/mock-session.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login').then((module) => module.LoginPage),
  },
  {
    path: 'overview',
    canActivate: [mockSessionGuard],
    loadComponent: () => import('./features/overview/mock-overview').then((module) => module.MockOverviewPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  { path: '**', redirectTo: 'overview' },
];
