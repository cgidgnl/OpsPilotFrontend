import { TestBed } from '@angular/core/testing';
import { MockSessionService } from './mock-session.service';

describe('MockSessionService', () => {
  const storageKey = 'opspilot.mock-role';

  beforeEach(() => {
    window.sessionStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('starts signed out when there is no saved role', () => {
    const session = TestBed.inject(MockSessionService);

    expect(session.currentRole()).toBeNull();
    expect(session.isSignedIn()).toBe(false);
  });

  it('persists the selected mock role and updates the signed-in state', () => {
    const session = TestBed.inject(MockSessionService);

    session.signInAs('operator');

    expect(session.currentRole()?.id).toBe('operator');
    expect(session.isSignedIn()).toBe(true);
    expect(window.sessionStorage.getItem(storageKey)).toBe('operator');
  });

  it('restores a valid saved role', () => {
    window.sessionStorage.setItem(storageKey, 'engineer');
    const restored = TestBed.inject(MockSessionService);
    expect(restored.currentRole()?.id).toBe('engineer');
  });

  it('ignores an unknown saved role', () => {
    window.sessionStorage.setItem(storageKey, 'unknown-role');
    const invalid = TestBed.inject(MockSessionService);
    expect(invalid.currentRole()).toBeNull();
  });

  it('clears both the in-memory role and persisted session on sign out', () => {
    const session = TestBed.inject(MockSessionService);
    session.signInAs('platform-admin');

    session.signOut();

    expect(session.currentRole()).toBeNull();
    expect(session.isSignedIn()).toBe(false);
    expect(window.sessionStorage.getItem(storageKey)).toBeNull();
  });
});
