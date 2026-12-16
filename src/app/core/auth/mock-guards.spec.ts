import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router } from '@angular/router';
import { MockSessionService } from './mock-session.service';
import { mockCapabilityGuard } from './mock-capability.guard';
import { mockSessionGuard } from './mock-session.guard';

describe('mock route guards', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('redirects signed-out users to login', () => {
    const result = TestBed.runInInjectionContext(() => mockSessionGuard({} as ActivatedRouteSnapshot, {} as never));

    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['createUrlTree']>)).toBe('/login');
  });

  it('allows a user with a saved mock session', () => {
    TestBed.inject(MockSessionService).signInAs('viewer');

    const result = TestBed.runInInjectionContext(() => mockSessionGuard({} as ActivatedRouteSnapshot, {} as never));

    expect(result).toBe(true);
  });

  it('allows a role with the requested capability', () => {
    TestBed.inject(MockSessionService).signInAs('operator');
    const route = { data: { requiredCapability: 'applications:configure' } } as unknown as ActivatedRouteSnapshot;

    const result = TestBed.runInInjectionContext(() => mockCapabilityGuard(route, {} as never));

    expect(result).toBe(true);
  });

  it('redirects a role without the requested capability to access denied', () => {
    TestBed.inject(MockSessionService).signInAs('viewer');
    const route = { data: { requiredCapability: 'applications:configure' } } as unknown as ActivatedRouteSnapshot;

    const result = TestBed.runInInjectionContext(() => mockCapabilityGuard(route, {} as never));

    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['createUrlTree']>)).toBe('/access-denied');
  });
});
