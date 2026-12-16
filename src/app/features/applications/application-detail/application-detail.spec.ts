import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { getMockRole } from '../../../core/auth/mock-roles';
import { MockSessionService } from '../../../core/auth/mock-session.service';
import { ApplicationDetail } from '../../../data-access/contracts/application';
import { PlatformApi } from '../../../data-access/platform-api';
import { ApplicationDetailPage } from './application-detail';

const application: ApplicationDetail = {
  id: 'app-42',
  name: 'checkout-api',
  description: 'Checkout service',
  ownerTeam: 'commerce',
  createdAt: '2026-12-01T10:00:00Z',
  criticality: 'HIGH',
  healthStatus: 'HEALTHY',
  environmentIds: ['prod-env'],
  openIncidentCount: 1,
  lastTelemetryAt: '2026-12-16T10:00:00Z',
  latestDeployment: null,
  monitoring: 'ACTIVE',
  environmentSummaries: [{ environmentId: 'prod-env', name: 'prod', description: 'Production', status: 'ACTIVE' }],
  relatedIncidents: [],
  environments: [{
    environmentId: 'prod-env',
    name: 'prod',
    baseUrl: 'https://checkout.example.com',
    healthPath: '/actuator/health',
    metricsPath: '/actuator/prometheus',
    springBootAdminName: 'checkout-api',
    anomaly: { metricName: 'logback.events', tag: 'level:error', errorThreshold: 3, windowSeconds: 120 },
    sources: { splunk: { index: 'main', searchFilter: 'service=checkout', secretRef: 'vault:splunk' } },
    notifications: { channels: [{ type: 'EMAIL', target: 'commerce@example.com' }] },
    enabled: true,
  }],
};

function resource<T>(value: T) {
  return { isLoading: () => false, error: () => undefined, hasValue: () => true, value: () => value, reload: vi.fn() };
}

describe('ApplicationDetailPage', () => {
  let fixture!: ComponentFixture<ApplicationDetailPage>;
  let validateRegistration: ReturnType<typeof vi.fn>;
  let testApplicationSource: ReturnType<typeof vi.fn>;

  function createPage(roleId: 'operator' | 'viewer') {
    const paramMap = convertToParamMap({ applicationId: application.id });
    validateRegistration = vi.fn().mockResolvedValue({
      valid: false,
      checks: [{ environment: 'prod', source: 'splunk', result: 'FAILED', message: 'Connection refused' }],
    });
    testApplicationSource = vi.fn().mockResolvedValue({
      source: 'health', result: 'OK', message: 'Health endpoint responded.', checkedAt: '2026-12-16T10:00:00Z',
    });

    TestBed.configureTestingModule({
      imports: [ApplicationDetailPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(paramMap), snapshot: { paramMap } } },
        { provide: MockSessionService, useValue: { currentRole: signal(getMockRole(roleId)) } },
        {
          provide: PlatformApi,
          useValue: {
            application: () => resource(application),
            incidentList: () => resource({ items: [], page: 0, size: 20, total: 0 }),
            validateRegistration,
            testApplicationSource,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ApplicationDetailPage);
  }

  it('renders production details and displays dry-run checks', async () => {
    createPage('operator');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('#application-detail-title')?.textContent).toContain('checkout-api');
    expect(element.textContent).toContain('Production environment details');
    expect(element.textContent).toContain('main');

    (element.querySelector('.application-check-actions button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(validateRegistration).toHaveBeenCalledWith(expect.objectContaining({
      application: expect.objectContaining({ name: 'checkout-api', criticality: 'HIGH' }),
      environments: [expect.objectContaining({ name: 'prod', baseUrl: 'https://checkout.example.com' })],
    }), 'operator');
    expect(element.querySelector('.connection-check--failed')?.textContent).toContain('Connection refused');
  });

  it('retests health and shows the returned success state', async () => {
    createPage('operator');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const healthButton = element.querySelector('button[aria-label="Test Health"]') as HTMLButtonElement;

    healthButton.click();
    await fixture.whenStable();

    expect(testApplicationSource).toHaveBeenCalledWith('app-42', 'prod-env', 'health', 'operator');
    expect(element.querySelector('.connection-check--ok')?.textContent).toContain('Health endpoint responded.');
  });

  it('does not expose configuration check actions to a Viewer', async () => {
    createPage('viewer');
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.application-check-actions')).toBeNull();
  });
});
