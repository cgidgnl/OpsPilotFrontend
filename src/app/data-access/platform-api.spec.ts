import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { PlatformApi } from './platform-api';

describe('PlatformApi incident requests', () => {
  let api: PlatformApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(PlatformApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts the selected decision and comment without including a user identity in the body', async () => {
    const receipt = {
      decisionId: 'decision-42',
      incidentId: 'incident-42',
      decision: 'ACCEPTED' as const,
      decidedBy: 'engineer@opspilot.local',
      decidedAt: '2026-12-16T10:00:00Z',
    };

    const response = api.recordIncidentDecision('incident-42', {
      decision: 'ACCEPTED',
      comment: 'Evidence supports the recommendation.',
    }, 'engineer');

    const request = http.expectOne('http://127.0.0.1:4301/api/incidents/incident-42/decision');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-Mock-Role')).toBe('engineer');
    expect(request.request.body).toEqual({
      decision: 'ACCEPTED',
      comment: 'Evidence supports the recommendation.',
    });

    request.flush(receipt, { status: 201, statusText: 'Created' });
    await expect(response).resolves.toEqual(receipt);
  });

  it('encodes incident IDs in investigation endpoint paths', async () => {
    const resource = TestBed.runInInjectionContext(() => api.incidentInvestigation(() => 'incident/with space'));
    TestBed.flushEffects();

    const request = http.expectOne('http://127.0.0.1:4301/api/incidents/incident%2Fwith%20space/investigation');
    expect(request.request.method).toBe('GET');
    request.flush({
      incidentId: 'incident/with space',
      status: 'RUNNING',
      likelyCause: null,
      confidence: null,
      evidence: [],
      recommendedAction: null,
      unknowns: [],
      completedAt: null,
    });
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()?.status).toBe('RUNNING');
  });

  it('sends incident list filters and pagination as query parameters', async () => {
    const query = signal({ status: 'OPEN', application: 'checkout-api', page: 1, size: 20 });
    const resource = TestBed.runInInjectionContext(() => api.incidentList(() => query()));
    TestBed.tick();

    const request = http.expectOne('http://127.0.0.1:4301/api/incidents?status=OPEN&application=checkout-api&page=1&size=20');
    expect(request.request.method).toBe('GET');
    request.flush({ items: [], page: 1, size: 20, total: 0 });
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()?.page).toBe(1);

    query.set({ status: 'CLOSED', application: 'inventory-api', page: 0, size: 20 });
    TestBed.tick();
    const updatedRequest = http.expectOne('http://127.0.0.1:4301/api/incidents?status=CLOSED&application=inventory-api&page=0&size=20');
    updatedRequest.flush({ items: [], page: 0, size: 20, total: 0 });
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  });

  it('skips audit requests while permission is disabled and sends the role when enabled', async () => {
    const enabled = signal(false);
    const resource = TestBed.runInInjectionContext(() => api.incidentAudit(
      () => 'incident-42',
      () => 'engineer',
      () => enabled(),
    ));
    TestBed.tick();
    expect(http.match(() => true)).toHaveLength(0);

    enabled.set(true);
    TestBed.tick();
    const request = http.expectOne('http://127.0.0.1:4301/api/incidents/incident-42/audit');
    expect(request.request.headers.get('X-Mock-Role')).toBe('engineer');
    request.flush({ incidentId: 'incident-42', entries: [] });
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()?.entries).toEqual([]);
  });

  it('sends registration fields and role headers to the registration endpoint', async () => {
    const environment = {
      name: 'prod',
      baseUrl: 'https://checkout.example.com',
      healthPath: '/actuator/health',
      metricsPath: '/actuator/prometheus',
      springBootAdminName: 'checkout-api',
      anomaly: { metricName: 'logback.events', tag: 'level:error', errorThreshold: 3, windowSeconds: 120 },
      sources: {},
      notifications: { channels: [] },
      enabled: true,
    };
    const input = {
      name: 'checkout-api', description: 'Checkout service', ownerTeam: 'commerce', criticality: 'HIGH' as const,
      environments: [environment],
    };
    const result = api.createRegistration(input, 'operator');
    const request = http.expectOne('http://127.0.0.1:4301/api/registrations');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-Mock-Role')).toBe('operator');
    expect(request.request.body).toEqual({
      application: { name: input.name, description: input.description, ownerTeam: input.ownerTeam, criticality: input.criticality },
      environments: [environment],
    });
    request.flush({ applicationId: 'app-42', environments: [], checks: {} }, { status: 201, statusText: 'Created' });
    await expect(result).resolves.toMatchObject({ applicationId: 'app-42' });
  });

  it('uses the monitoring status endpoint with the requested action and reason', async () => {
    const result = api.setApplicationMonitoring('app-42', false, 'Maintenance window', 'operator');
    const request = http.expectOne('http://127.0.0.1:4301/api/applications/app-42/status');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ enabled: false, reason: 'Maintenance window' });
    expect(request.request.headers.get('X-Mock-Role')).toBe('operator');
    request.flush({ applicationId: 'app-42', monitoring: 'PAUSED', changedAt: '2026-12-16T10:00:00Z' });
    await expect(result).resolves.toMatchObject({ monitoring: 'PAUSED' });
  });

  it('retests a source using the application environment test endpoint', async () => {
    const result = api.testApplicationSource('app-42', 'prod-env', 'azure-devops', 'operator');
    const request = http.expectOne('http://127.0.0.1:4301/api/applications/app-42/environments/prod-env/test/azure-devops');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-Mock-Role')).toBe('operator');
    request.flush({ source: 'azure-devops', result: 'OK', message: 'connection verified', checkedAt: '2026-12-16T10:00:00Z' });
    await expect(result).resolves.toMatchObject({ result: 'OK' });
  });

  it('encodes application IDs for environment updates and application deletion', async () => {
    const input = {
      name: 'prod', baseUrl: 'https://checkout.example.com', healthPath: '/health', metricsPath: '/metrics',
      springBootAdminName: 'checkout-api',
      anomaly: { metricName: 'errors', tag: 'level:error', errorThreshold: 3, windowSeconds: 120 },
      sources: {}, notifications: { channels: [] }, enabled: true,
    };
    const update = api.updateApplicationEnvironment('app/42', 'prod', input, 'operator');
    const updateRequest = http.expectOne('http://127.0.0.1:4301/api/applications/app%2F42/environments/prod');
    expect(updateRequest.request.method).toBe('PUT');
    updateRequest.flush({ ...input, environmentId: 'prod' });
    await expect(update).resolves.toMatchObject({ environmentId: 'prod' });

    const deletion = api.deleteApplication('app/42', 'operator');
    const deleteRequest = http.expectOne('http://127.0.0.1:4301/api/applications/app%2F42');
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.headers.get('X-Mock-Role')).toBe('operator');
    deleteRequest.flush(null, { status: 204, statusText: 'No Content' });
    await expect(deletion).resolves.toBeNull();
  });
});
