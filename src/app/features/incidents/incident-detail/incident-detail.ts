import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MockSessionService } from '../../../core/auth/mock-session.service';
import { PlatformApi } from '../../../data-access/platform-api';
import { IncidentDecisionValue } from '../../../data-access/contracts/incident';
import { PageStateComponent } from '../../../shared/page-state/page-state';

@Component({
  selector: 'app-incident-detail',
  imports: [DatePipe, RouterLink, PageStateComponent],
  templateUrl: './incident-detail.html',
})
export class IncidentDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(PlatformApi);
  private readonly session = inject(MockSessionService);
  private readonly routeParams = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  protected readonly incidentId = computed(() => this.routeParams().get('incidentId') ?? '');
  protected readonly incident = this.api.incident(() => this.incidentId());
  protected readonly investigation = this.api.incidentInvestigation(() => this.incidentId());
  protected readonly canReadAudit = computed(() => {
    const permissions: readonly string[] = this.session.currentRole()?.permissionKeys ?? [];
    return permissions.includes('audit:read');
  });
  protected readonly canReadSensitiveEvidence = computed(() => {
    const permissions: readonly string[] = this.session.currentRole()?.permissionKeys ?? [];
    return permissions.includes('evidence:read-sensitive');
  });
  protected readonly audit = this.api.incidentAudit(
    () => this.incidentId(),
    () => this.session.currentRole()?.id,
    () => this.canReadAudit(),
  );
  protected readonly selectedDecision = signal<IncidentDecisionValue | ''>('');
  protected readonly decisionComment = signal('');
  protected readonly submittingDecision = signal(false);
  protected readonly decisionError = signal('');
  protected readonly decisionReceipt = signal<{ decisionId: string; decidedBy: string; decidedAt: string } | null>(null);
  protected readonly finalDecision = computed(() => {
    if (!this.audit.hasValue()) return null;
    return this.audit.value().entries.slice().reverse().find((entry) =>
      entry.type === 'DECISION' && (entry.decision === 'ACCEPTED' || entry.decision === 'REJECTED'),
    ) ?? null;
  });
  protected readonly canDecide = computed(() => {
    const permissions: readonly string[] = this.session.currentRole()?.permissionKeys ?? [];
    return permissions.includes('recommendation:decide') &&
      this.incident.hasValue() && this.incident.value().status === 'OPEN' &&
      this.investigation.hasValue() && this.investigation.value().status === 'COMPLETED' &&
      this.audit.hasValue() && !this.finalDecision();
  });

  protected async recordDecision(): Promise<void> {
    const roleId = this.session.currentRole()?.id;
    const decision = this.selectedDecision();
    const comment = this.decisionComment().trim();
    if (!roleId || !decision || !comment || !this.canDecide() || this.submittingDecision()) return;

    this.submittingDecision.set(true);
    this.decisionError.set('');
    this.decisionReceipt.set(null);
    try {
      const receipt = await this.api.recordIncidentDecision(this.incidentId(), { decision, comment }, roleId);
      this.decisionReceipt.set(receipt);
      this.audit.reload();
      this.incident.reload();
    } catch (error) {
      this.decisionError.set(error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
        ? error.error.message
        : 'The decision could not be recorded. Refresh the incident and try again.');
      this.audit.reload();
    } finally {
      this.submittingDecision.set(false);
    }
  }

  protected setSelectedDecision(value: string): void {
    if (value === 'ACCEPTED' || value === 'REJECTED' || value === 'NEEDS_MORE_INFO') {
      this.selectedDecision.set(value);
    } else {
      this.selectedDecision.set('');
    }
  }

  protected titleFor(type: string): string {
    return type.toLowerCase().replaceAll('_', ' ');
  }

  protected confidenceLabel(confidence: string | null): string {
    return confidence ? `${confidence.charAt(0)}${confidence.slice(1).toLowerCase()} confidence` : 'Confidence unavailable';
  }

  protected decisionLabel(decision: string | undefined): string {
    if (decision === 'ACCEPTED') return 'Accepted';
    if (decision === 'REJECTED') return 'Rejected';
    if (decision === 'NEEDS_MORE_INFO') return 'Needs more information';
    return decision?.replaceAll('_', ' ') ?? 'Decision';
  }
}
