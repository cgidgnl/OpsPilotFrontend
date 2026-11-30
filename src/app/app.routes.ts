import { Routes } from '@angular/router';
import { mockCapabilityGuard } from './core/auth/mock-capability.guard';
import { mockSessionGuard } from './core/auth/mock-session.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login').then((module) => module.LoginPage),
  },
  {
    path: '',
    canActivateChild: [mockSessionGuard],
    loadComponent: () => import('./core/shell/app-shell').then((module) => module.AppShell),
    children: [
      {
        path: 'overview',
        loadComponent: () => import('./features/overview/mock-overview').then((module) => module.MockOverviewPage),
      },
      {
        path: 'incidents',
        pathMatch: 'full',
        canActivate: [mockCapabilityGuard],
        loadComponent: () => import('./shared/feature-placeholder/feature-placeholder').then((module) => module.FeaturePlaceholderPage),
        data: {
          requiredCapability: 'incidents:read',
          title: 'Incidents',
          description: 'The incident queue will bring detection, severity, ownership, and lifecycle into one triage view.',
          roadmapPhase: 'Phase 3',
        },
      },
      {
        path: 'incidents/:incidentId',
        canActivate: [mockCapabilityGuard],
        loadComponent: () => import('./shared/feature-placeholder/feature-placeholder').then((module) => module.FeaturePlaceholderPage),
        data: {
          requiredCapability: 'incidents:read',
          title: 'Incident detail',
          description: 'Incident evidence, investigation results, recommendations, and decision history will appear here.',
          roadmapPhase: 'Phase 4',
        },
      },
      {
        path: 'applications',
        canActivate: [mockCapabilityGuard],
        loadComponent: () => import('./features/applications/application-list/application-list').then((module) => module.ApplicationListPage),
        data: { requiredCapability: 'applications:read' },
      },
      {
        path: 'applications/:applicationId',
        canActivate: [mockCapabilityGuard],
        loadComponent: () => import('./features/applications/application-detail/application-detail').then((module) => module.ApplicationDetailPage),
        data: { requiredCapability: 'applications:read' },
      },
      {
        path: 'integrations',
        canActivate: [mockCapabilityGuard],
        loadComponent: () => import('./shared/feature-placeholder/feature-placeholder').then((module) => module.FeaturePlaceholderPage),
        data: {
          requiredCapability: 'integrations:read',
          title: 'Integrations',
          description: 'Review deployment, log, metrics, and tracing source health.',
          roadmapPhase: 'Phase 5',
        },
      },
      {
        path: 'settings',
        canActivate: [mockCapabilityGuard],
        loadComponent: () => import('./shared/feature-placeholder/feature-placeholder').then((module) => module.FeaturePlaceholderPage),
        data: {
          requiredCapability: 'policies:configure',
          title: 'Settings',
          description: 'Manage the configuration and policies available to your role.',
          roadmapPhase: 'Phase 5',
        },
      },
      {
        path: 'access-denied',
        loadComponent: () => import('./shared/feature-placeholder/feature-placeholder').then((module) => module.FeaturePlaceholderPage),
        data: {
          title: 'Access unavailable',
          description: 'This role does not have the capability required for that area.',
          roadmapPhase: 'Role preview',
          state: 'forbidden',
        },
      },
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
    ],
  },
  { path: '**', redirectTo: '' },
];
