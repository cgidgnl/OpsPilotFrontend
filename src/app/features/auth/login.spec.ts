import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LoginPage } from './login';
import { MockSessionService } from '../../core/auth/mock-session.service';

@Component({ template: '<h1>Overview target</h1>' })
class OverviewTarget {}

describe('LoginPage', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    window.sessionStorage.clear();
    await TestBed.configureTestingModule({
      providers: [provideRouter([
        { path: 'login', component: LoginPage },
        { path: 'overview', component: OverviewTarget },
      ])],
    }).compileComponents();
    harness = await RouterTestingHarness.create('/login');
  });

  it('requires a role selection before continuing and persists the chosen persona', async () => {
    const element = harness.routeDebugElement!.nativeElement as HTMLElement;
    const continueButton = element.querySelector('.continue-button') as HTMLButtonElement;
    expect(continueButton.disabled).toBe(true);

    (element.querySelector('.role-card--engineer') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    expect((element.querySelector('.role-card--engineer') as HTMLButtonElement).getAttribute('aria-pressed')).toBe('true');
    expect(continueButton.disabled).toBe(false);

    continueButton.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/overview');
    expect(TestBed.inject(MockSessionService).currentRole()?.id).toBe('engineer');
    expect(window.sessionStorage.getItem('opspilot.mock-role')).toBe('engineer');
    expect(harness.routeNativeElement?.textContent).toContain('Overview target');
  });

  it('switches the theme from the login screen', async () => {
    const element = harness.routeDebugElement!.nativeElement as HTMLElement;
    const themeButton = element.querySelector('.theme-toggle') as HTMLButtonElement;
    expect(themeButton.getAttribute('aria-label')).toBe('Switch to dark mode');

    themeButton.click();
    await harness.fixture.whenStable();

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect((element.querySelector('.theme-toggle') as HTMLButtonElement).getAttribute('aria-pressed')).toBe('true');
  });
});
