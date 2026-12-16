import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MockSessionService } from '../../../core/auth/mock-session.service';
import { PlatformApi } from '../../../data-access/platform-api';
import { IncidentDetailPage } from './incident-detail';

const incident = {
  id: 'incident-42',
  application: 'checkout-api',
  environment: 'production',
  type: 'ERROR_SPIKE',
  status: 'OPEN',
  openedAt: '2026-12-16T10:00:00Z',
  eventCount: 3,
  stage: 'AWAITING_REVIEW' as const,
  sourcesRead: ['splunk'],
  sourcesFailed: [],
};

const investigation = {
  incidentId: 'incident-42',
  status: 'COMPLETED' as const,
  likelyCause: 'An upstream timeout followed a deployment.',
  confidence: 'MEDIUM' as const,
  evidence: [{ id: 'e-1', source: 'Splunk', summary: 'Timeouts increased.', link: null }],
  recommendedAction: 'Review the latest deployment.',
  unknowns: ['Current health has not been confirmed.'],
  completedAt: '2026-12-16T10:10:00Z',
};

function resource<T>(value: T) {
  return {
    isLoading: () => false,
    error: () => undefined,
    hasValue: () => true,
    value: () => value,
    reload: vi.fn(),
  };
}

describe('IncidentDetailPage', () => {
  let fixture!: ComponentFixture<IncidentDetailPage>;
  let recordDecision: ReturnType<typeof vi.fn>;

  function createPage(roleId: string, permissionKeys: readonly string[], auditEntries: Array<Record<string, unknown>> = []) {
    const paramMap = convertToParamMap({ incidentId: incident.id });
    const auditResource = resource({ incidentId: incident.id, entries: auditEntries });
    recordDecision = vi.fn().mockResolvedValue({
      decisionId: 'decision-42',
      incidentId: incident.id,
      decision: 'NEEDS_MORE_INFO',
      decidedBy: 'engineer@opspilot.local',
      decidedAt: '2026-12-16T10:15:00Z',
    });

    TestBed.configureTestingModule({
      imports: [IncidentDetailPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(paramMap), snapshot: { paramMap } } },
        { provide: MockSessionService, useValue: { currentRole: signal({ id: roleId, permissionKeys }) } },
        {
          provide: PlatformApi,
          useValue: {
            incident: () => resource(incident),
            incidentInvestigation: () => resource(investigation),
            incidentAudit: () => auditResource,
            recordIncidentDecision: recordDecision,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(IncidentDetailPage);
    return auditResource;
  }

  it('lets an authorized Engineer submit an auditable decision with a comment', async () => {
    createPage('engineer', ['recommendation:decide', 'audit:read', 'evidence:read-sensitive']);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('checkout-api');
    expect(element.textContent).toContain('Timeouts increased.');
    expect((element.querySelector('.decision-submit') as HTMLButtonElement).disabled).toBe(true);

    const decisionSelect = element.querySelector('.decision-field select') as HTMLSelectElement;
    decisionSelect.value = 'NEEDS_MORE_INFO';
    decisionSelect.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect((element.querySelector('.decision-submit') as HTMLButtonElement).disabled).toBe(true);
    const comment = element.querySelector('.decision-field textarea') as HTMLTextAreaElement;
    comment.value = 'Please confirm current service health.';
    comment.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect((element.querySelector('.decision-submit') as HTMLButtonElement).disabled).toBe(false);

    (element.querySelector('.decision-submit') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(recordDecision).toHaveBeenCalledWith(incident.id, {
      decision: 'NEEDS_MORE_INFO',
      comment: 'Please confirm current service health.',
    }, 'engineer');
    expect(element.textContent).toContain('Decision recorded');
  });

  it('hides decision controls and audit entries from a Viewer', async () => {
    createPage('viewer', ['incidents:read', 'investigations:read', 'evidence:read-summary']);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.decision-field')).toBeNull();
    expect(element.textContent).toContain('Audit history is not available for this role.');
  });

  it('shows a final decision from the audit trail without offering another decision', async () => {
    createPage('engineer', ['recommendation:decide', 'audit:read'], [{
      type: 'DECISION',
      at: '2026-12-16T10:15:00Z',
      by: 'engineer@opspilot.local',
      decision: 'ACCEPTED',
      comment: 'Evidence supports the recommendation.',
    }]);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Accepted');
    expect(element.querySelector('.decision-field')).toBeNull();
  });
});
