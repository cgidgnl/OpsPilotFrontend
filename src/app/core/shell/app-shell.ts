import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MockRoleProfile } from '../auth/mock-roles';
import { MockSessionService } from '../auth/mock-session.service';
import { ThemeService } from '../theme/theme.service';
import { PlatformApi } from '../../data-access/platform-api';

const navigationItems = [
  { label: 'Overview', path: '/overview', capability: 'overview:read', initials: 'OV' },
  { label: 'Incidents', path: '/incidents', capability: 'incidents:read', initials: 'IN' },
  { label: 'Applications', path: '/applications', capability: 'applications:read', initials: 'AP' },
  { label: 'Integrations', path: '/integrations', capability: 'integrations:read', initials: 'IG' },
  { label: 'Settings', path: '/settings', capability: 'policies:configure', initials: 'ST' },
] as const;

function canSeeNavigationItem(role: MockRoleProfile | null, capability: string): boolean {
  if (!role) {
    return false;
  }

  const permissions: readonly string[] = role.permissionKeys;
  return permissions.includes(capability);
}

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-shell',
  templateUrl: './app-shell.html',
})
export class AppShell {
  private readonly session = inject(MockSessionService);
  private readonly router = inject(Router);
  private readonly api = inject(PlatformApi);
  protected readonly theme = inject(ThemeService);
  protected readonly role = computed(() => this.session.currentRole());
  protected readonly openIncidents = this.api.incidentList(() => ({ status: 'OPEN', page: 0, size: 1 }));
  protected readonly navigation = computed(() =>
    navigationItems.filter((item) => canSeeNavigationItem(this.role(), item.capability)),
  );

  protected signOut(): void {
    this.session.signOut();
    void this.router.navigateByUrl('/login');
  }

  protected toggleTheme(): void {
    this.theme.toggle();
  }
}
