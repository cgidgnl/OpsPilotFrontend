import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { getMockRole } from '../../../core/auth/mock-roles';
import { MockSessionService } from '../../../core/auth/mock-session.service';
import { ApplicationSummary } from '../../../data-access/contracts/application';
import { PlatformApi } from '../../../data-access/platform-api';
import { ApplicationListPage } from './application-list';

const application: ApplicationSummary = {
  id: 'app-42',
  name: 'checkout-api',
  description: 'Checkout service',
  ownerTeam: 'commerce',
  environments: [],
  createdAt: '2026-12-01T10:00:00Z',
  criticality: 'HIGH',
  healthStatus: 'HEALTHY',
  environmentIds: ['prod-env'],
  openIncidentCount: 2,
  lastTelemetryAt: '2026-12-16T10:00:00Z',
  latestDeployment: null,
  monitoring: 'ACTIVE',
};

function resource<T>(value: T) {
  return { isLoading: () => false, error: () => undefined, hasValue: () => true, value: () => value, reload: vi.fn() };
}

describe('ApplicationListPage', () => {
  let fixture!: ComponentFixture<ApplicationListPage>;

  function createPage(roleId: 'operator' | 'viewer') {
    TestBed.configureTestingModule({
      imports: [ApplicationListPage],
      providers: [
        provideRouter([]),
        { provide: MockSessionService, useValue: { currentRole: signal(getMockRole(roleId)) } },
        {
          provide: PlatformApi,
          useValue: {
            applications: () => resource({ items: [application], generatedAt: '2026-12-16T10:00:00Z' }),
            environments: () => resource({ items: [{ environmentId: 'prod-env', name: 'Production', description: 'Production', applicationCount: 1, status: 'ACTIVE' }] }),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ApplicationListPage);
  }

  it('filters applications by name and shows an empty state when no result matches', async () => {
    createPage('viewer');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.application-name-link')?.textContent).toContain('checkout-api');

    const search = element.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'missing-service';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(element.querySelector('.application-name-link')).toBeNull();
    expect(element.textContent).toContain('No applications match');
  });

  it('hides registration and management actions from a Viewer', async () => {
    createPage('viewer');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.primary-action')).toBeNull();
    expect(element.querySelector('.application-table thead th:last-child')?.textContent).not.toContain('Actions');
    expect(element.querySelector('.application-table .row-actions')).toBeNull();
  });

  it('opens the Production environment form and hides disabled source options', async () => {
    createPage('operator');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    (element.querySelector('.primary-action') as HTMLButtonElement).click();
    await fixture.whenStable();
    (element.querySelector('.registration-environments-heading button') as HTMLButtonElement).click();
    await fixture.whenStable();

    const readonlyName = element.querySelector('.environment-form input[readonly]') as HTMLInputElement;
    expect(readonlyName.value).toBe('Production');
    expect(element.querySelector('.environment-form')).not.toBeNull();
    expect(element.textContent).toContain('Add Splunk source');
    expect(element.textContent).toContain('Add GitHub source');
    expect(element.textContent).toContain('Add Azure DevOps source');
    expect(element.textContent).not.toContain('Add Loki source');
    expect(element.textContent).not.toContain('Add Prometheus source');
  });
});
