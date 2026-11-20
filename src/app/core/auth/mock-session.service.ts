import { computed, Service, signal } from '@angular/core';
import { getMockRole, MockRoleId, MockRoleProfile } from './mock-roles';

const storageKey = 'opspilot.mock-role';

function readSavedRole(): MockRoleProfile | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return getMockRole(window.sessionStorage.getItem(storageKey)) ?? null;
  } catch {
    return null;
  }
}

@Service()
export class MockSessionService {
  readonly currentRole = signal<MockRoleProfile | null>(readSavedRole());
  readonly isSignedIn = computed(() => this.currentRole() !== null);

  signInAs(roleId: MockRoleId): void {
    const role = getMockRole(roleId);
    if (!role) {
      return;
    }

    this.currentRole.set(role);
    try {
      window.sessionStorage.setItem(storageKey, role.id);
    } catch {
      // The in-memory session remains available if browser storage is disabled.
    }
  }

  signOut(): void {
    this.currentRole.set(null);
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // Clearing the in-memory session is sufficient for this local preview.
    }
  }
}
