import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe, DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, maxLength, min, pattern, required, submit } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { ApplicationEnvironment, ApplicationEnvironmentWriteInput, ApplicationHealth, ApplicationMetricRule, ApplicationSummary, ApplicationWriteInput } from '../../../data-access/contracts/application';
import { PlatformApi } from '../../../data-access/platform-api';
import { MockSessionService } from '../../../core/auth/mock-session.service';
import { PageStateComponent } from '../../../shared/page-state/page-state';

interface EnvironmentDraft {
  name: string; baseUrl: string; healthPath: string; metricsPath: string; springBootAdminName: string;
  metricName: string; anomalyTag: string; errorThreshold: number; windowSeconds: number;
  splunkEnabled: boolean; githubEnabled: boolean; azureDevOpsEnabled: boolean; lokiEnabled: boolean; prometheusEnabled: boolean;
  splunkIndex: string; splunkSearchFilter: string; splunkSecretRef: string;
  githubRepo: string; githubSecretRef: string;
  azureOrganization: string; azureProject: string; azurePipelineIds: string; azureSecretRef: string;
  lokiUrl: string; lokiQuery: string; lokiSecretRef: string;
  prometheusUrl: string; prometheusQuery: string; prometheusSecretRef: string;
  runbookUrls: string; emailTarget: string; teamsTarget: string; enabled: boolean;
}

const emptyEnvironmentDraft = (): EnvironmentDraft => ({
  name: '', baseUrl: '', healthPath: '/actuator/health', metricsPath: '/actuator/prometheus', springBootAdminName: '',
  metricName: 'logback.events', anomalyTag: 'level:error', errorThreshold: 3, windowSeconds: 120,
  splunkEnabled: false, githubEnabled: false, azureDevOpsEnabled: false, lokiEnabled: false, prometheusEnabled: false,
  splunkIndex: '', splunkSearchFilter: '', splunkSecretRef: '', githubRepo: '', githubSecretRef: '',
  azureOrganization: '', azureProject: '', azurePipelineIds: '', azureSecretRef: '', runbookUrls: '',
  lokiUrl: '', lokiQuery: '', lokiSecretRef: '', prometheusUrl: '', prometheusQuery: '', prometheusSecretRef: '',
  emailTarget: '', teamsTarget: '', enabled: true,
});

@Component({
  selector: 'app-application-list',
  imports: [DatePipe, FormField, PageStateComponent, RouterLink],
  templateUrl: './application-list.html',
  styleUrl: './application-list.css',
  host: { '(document:keydown.escape)': 'onEscape($event)' },
})
export class ApplicationListPage {
  private readonly api = inject(PlatformApi);
  private readonly document = inject(DOCUMENT);
  private readonly session = inject(MockSessionService);
  protected readonly role = computed(() => this.session.currentRole());
  protected readonly canManageApplications = computed(() => {
    const permissions: readonly string[] = this.role()?.permissionKeys ?? [];
    return permissions.includes('applications:configure');
  });
  protected readonly applications = this.api.applications();
  protected readonly environments = this.api.environments();
  protected readonly search = signal('');
  protected readonly healthFilter = signal<'ALL' | ApplicationHealth>('ALL');
  protected readonly environmentFilter = signal('ALL');
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<ApplicationSummary | null>(null);
  protected readonly deleteTarget = signal<ApplicationSummary | null>(null);
  protected readonly submitting = signal(false);
  protected readonly deleting = signal(false);
  protected readonly formError = signal('');
  protected readonly deleteError = signal('');
  protected readonly saveNotice = signal('');
  protected readonly environmentTarget = signal<ApplicationSummary | null>(null);
  protected readonly environmentEntries = signal<ApplicationEnvironment[]>([]);
  protected readonly environmentEditorOpen = signal(false);
  protected readonly editingEnvironment = signal<ApplicationEnvironment | null>(null);
  protected readonly environmentSubmitting = signal(false);
  protected readonly environmentDeleting = signal('');
  protected readonly environmentError = signal('');
  protected readonly environmentModel = signal<EnvironmentDraft>(emptyEnvironmentDraft());
  protected readonly environmentForm = form(this.environmentModel, (schema) => {
    required(schema.name, { message: 'Environment name is required.' });
    required(schema.baseUrl, { message: 'Base URL is required.' });
    pattern(schema.baseUrl, /^https?:\/\/[^\s]+$/i, { message: 'Enter a valid HTTP or HTTPS URL.' });
    required(schema.healthPath, { message: 'Health path is required.' });
    required(schema.metricsPath, { message: 'Metrics path is required.' });
    required(schema.metricName, { message: 'Anomaly metric name is required.' });
    min(schema.errorThreshold, 1, { message: 'Threshold must be at least 1.' });
    min(schema.windowSeconds, 1, { message: 'Window must be at least 1 second.' });
    pattern(schema.azurePipelineIds, /^\s*(?:\d+(?:\s*,\s*\d+)*)?\s*$/, { message: 'Enter pipeline IDs as comma-separated whole numbers.' });
    required(schema.lokiUrl, { message: 'Loki URL is required.', when: ({ valueOf }) => valueOf(schema.lokiEnabled) });
    pattern(schema.lokiUrl, /^https?:\/\/[^\s]+$/i, { message: 'Enter a valid HTTP or HTTPS URL.', when: ({ valueOf }) => valueOf(schema.lokiEnabled) });
    required(schema.lokiQuery, { message: 'Loki query is required.', when: ({ valueOf }) => valueOf(schema.lokiEnabled) });
    required(schema.lokiSecretRef, { message: 'Secret reference is required.', when: ({ valueOf }) => valueOf(schema.lokiEnabled) });
    required(schema.prometheusUrl, { message: 'Prometheus URL is required.', when: ({ valueOf }) => valueOf(schema.prometheusEnabled) });
    pattern(schema.prometheusUrl, /^https?:\/\/[^\s]+$/i, { message: 'Enter a valid HTTP or HTTPS URL.', when: ({ valueOf }) => valueOf(schema.prometheusEnabled) });
    required(schema.prometheusQuery, { message: 'Prometheus query is required.', when: ({ valueOf }) => valueOf(schema.prometheusEnabled) });
    required(schema.prometheusSecretRef, { message: 'Secret reference is required.', when: ({ valueOf }) => valueOf(schema.prometheusEnabled) });
  });
  protected readonly applicationModel = signal<ApplicationWriteInput>({
    name: '',
    description: '',
    ownerTeam: '',
    runbookUrl: '',
    metrics: [],
  });
  protected readonly applicationForm = form(this.applicationModel, (schema) => {
    required(schema.name, { message: 'Application name is required.' });
    pattern(schema.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: 'Use lowercase letters, numbers, and single hyphens, such as loans-service.',
    });
    required(schema.description, { message: 'Description is required.' });
    maxLength(schema.description, 1000, { message: 'Description must be 1000 characters or fewer.' });
    required(schema.ownerTeam, { message: 'Owner team is required.' });
    maxLength(schema.ownerTeam, 120, { message: 'Owner team must be 120 characters or fewer.' });
    required(schema.runbookUrl, { message: 'Runbook URL is required.' });
    pattern(schema.runbookUrl, /^https?:\/\/[^\s]+$/i, {
      message: 'Enter a valid HTTP or HTTPS URL.',
    });
  });

  protected readonly filteredApplications = computed(() => {
    if (!this.applications.hasValue()) {
      return [];
    }

    const query = this.search().trim().toLowerCase();
    const health = this.healthFilter();
    const environment = this.environmentFilter();

    return this.applications.value().items.filter((application) => {
      const matchesQuery = `${application.name} ${application.ownerTeam}`.toLowerCase().includes(query);
      return (
        matchesQuery &&
        (health === 'ALL' || application.healthStatus === health) &&
        (environment === 'ALL' || application.environmentIds.includes(environment))
      );
    });
  });

  protected updateSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected updateHealth(event: Event): void {
    this.healthFilter.set((event.target as HTMLSelectElement).value as 'ALL' | ApplicationHealth);
  }

  protected updateEnvironment(event: Event): void {
    this.environmentFilter.set((event.target as HTMLSelectElement).value);
  }

  protected openCreateForm(): void {
    this.editing.set(null);
    this.formError.set('');
    this.saveNotice.set('');
    this.applicationModel.set({ name: '', description: '', ownerTeam: '', runbookUrl: '', metrics: [] });
    this.formOpen.set(true);
  }

  protected openEditForm(application: ApplicationSummary): void {
    this.editing.set(application);
    this.formError.set('');
    this.saveNotice.set('');
    this.applicationModel.set({
      name: application.name,
      description: application.description,
      ownerTeam: application.ownerTeam,
      runbookUrl: application.runbookUrl,
      metrics: application.metrics.map((metric) => ({ ...metric })),
    });
    this.formOpen.set(true);
  }

  protected closeForm(): void {
    if (!this.submitting()) {
      this.formOpen.set(false);
    }
  }

  protected onEscape(event: Event): void {
    if (this.environmentTarget()) {
      event.preventDefault();
      if (this.environmentEditorOpen() && !this.environmentSubmitting()) this.environmentEditorOpen.set(false);
      else if (!this.environmentSubmitting()) this.closeEnvironments();
      return;
    }
    if (this.formOpen() && !this.submitting()) {
      event.preventDefault();
      this.closeForm();
    }
  }

  protected openEnvironments(application: ApplicationSummary): void {
    this.environmentTarget.set(application);
    this.environmentEntries.set(application.environments ?? []);
    this.environmentEditorOpen.set(false);
    this.environmentError.set('');
  }

  protected closeEnvironments(): void {
    if (!this.environmentSubmitting()) this.environmentTarget.set(null);
  }

  protected openEnvironmentForm(environment?: ApplicationEnvironment): void {
    this.editingEnvironment.set(environment ?? null);
    this.environmentError.set('');
    this.environmentModel.set(environment ? this.toEnvironmentDraft(environment) : emptyEnvironmentDraft());
    this.environmentEditorOpen.set(true);
  }

  protected closeEnvironmentForm(): void {
    if (!this.environmentSubmitting()) this.environmentEditorOpen.set(false);
  }

  protected async saveEnvironment(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const application = this.environmentTarget();
    const roleId = this.role()?.id;
    if (!application || !roleId || !this.canManageApplications()) return;

    await submit(this.environmentForm, async () => {
      this.environmentSubmitting.set(true);
      this.environmentError.set('');
      try {
        const input = this.toEnvironmentInput(this.environmentModel());
        const current = this.editingEnvironment();
        const saved = current
          ? await this.api.updateApplicationEnvironment(application.id, current.environmentId, input, roleId)
          : await this.api.createApplicationEnvironment(application.id, input, roleId);
        this.environmentEntries.update((items) => current
          ? items.map((item) => item.environmentId === current.environmentId ? saved : item)
          : [...items, saved]);
        this.applications.reload();
        this.environments.reload();
        this.environmentEditorOpen.set(false);
        this.saveNotice.set(`${saved.name} environment ${current ? 'updated' : 'added'} for ${application.name}.`);
      } catch (error) {
        this.environmentError.set(this.getErrorMessage(error, 'The environment could not be saved.'));
      } finally {
        this.environmentSubmitting.set(false);
      }
    });
  }

  protected async deleteEnvironment(environment: ApplicationEnvironment): Promise<void> {
    const application = this.environmentTarget();
    const roleId = this.role()?.id;
    const confirmed = this.document.defaultView?.confirm(`Delete the ${environment.name} environment from ${application?.name}?`);
    if (!application || !roleId || !this.canManageApplications() || !confirmed) return;

    this.environmentDeleting.set(environment.environmentId);
    this.environmentError.set('');
    try {
      await this.api.deleteApplicationEnvironment(application.id, environment.environmentId, roleId);
      this.environmentEntries.update((items) => items.filter((item) => item.environmentId !== environment.environmentId));
      this.applications.reload();
      this.environments.reload();
      this.saveNotice.set(`${environment.name} environment was deleted from ${application.name}.`);
    } catch (error) {
      this.environmentError.set(this.getErrorMessage(error, 'The environment could not be deleted.'));
    } finally {
      this.environmentDeleting.set('');
    }
  }

  private toEnvironmentDraft(environment: ApplicationEnvironment): EnvironmentDraft {
    const channels = environment.notifications.channels;
    const splunk = environment.sources.splunk;
    const github = environment.sources.github;
    const azureDevOps = environment.sources.azureDevOps;
    const loki = environment.sources.loki;
    const prometheus = environment.sources.prometheus;
    return {
      ...emptyEnvironmentDraft(), name: environment.name, baseUrl: environment.baseUrl,
      healthPath: environment.healthPath, metricsPath: environment.metricsPath,
      springBootAdminName: environment.springBootAdminName, metricName: environment.anomaly.metricName,
      anomalyTag: environment.anomaly.tag, errorThreshold: environment.anomaly.errorThreshold,
      windowSeconds: environment.anomaly.windowSeconds,
      splunkEnabled: !!splunk, githubEnabled: !!github, azureDevOpsEnabled: !!azureDevOps,
      lokiEnabled: !!loki, prometheusEnabled: !!prometheus,
      splunkIndex: splunk?.index ?? '', splunkSearchFilter: splunk?.searchFilter ?? '', splunkSecretRef: splunk?.secretRef ?? '',
      githubRepo: github?.repo ?? '', githubSecretRef: github?.secretRef ?? '',
      azureOrganization: azureDevOps?.organization ?? '', azureProject: azureDevOps?.project ?? '',
      azurePipelineIds: azureDevOps?.pipelineIds.join(', ') ?? '', azureSecretRef: azureDevOps?.secretRef ?? '',
      lokiUrl: loki?.url ?? '', lokiQuery: loki?.query ?? '', lokiSecretRef: loki?.secretRef ?? '',
      prometheusUrl: prometheus?.url ?? '', prometheusQuery: prometheus?.query ?? '', prometheusSecretRef: prometheus?.secretRef ?? '',
      runbookUrls: environment.knowledge.runbookUrls.join('\n'),
      emailTarget: channels.find((channel) => channel.type === 'EMAIL')?.target ?? '',
      teamsTarget: channels.find((channel) => channel.type === 'TEAMS')?.target ?? '', enabled: environment.enabled,
    };
  }

  protected addDataSource(source: 'splunk' | 'github' | 'azureDevOps' | 'loki' | 'prometheus'): void {
    this.environmentModel.update((draft) => ({
      ...draft,
      ...(source === 'splunk' ? { splunkEnabled: true } : {}),
      ...(source === 'github' ? { githubEnabled: true } : {}),
      ...(source === 'azureDevOps' ? { azureDevOpsEnabled: true } : {}),
      ...(source === 'loki' ? { lokiEnabled: true } : {}),
      ...(source === 'prometheus' ? { prometheusEnabled: true } : {}),
    }));
  }

  protected removeDataSource(source: 'splunk' | 'github' | 'azureDevOps' | 'loki' | 'prometheus'): void {
    this.environmentModel.update((draft) => ({
      ...draft,
      ...(source === 'splunk' ? { splunkEnabled: false, splunkIndex: '', splunkSearchFilter: '', splunkSecretRef: '' } : {}),
      ...(source === 'github' ? { githubEnabled: false, githubRepo: '', githubSecretRef: '' } : {}),
      ...(source === 'azureDevOps' ? { azureDevOpsEnabled: false, azureOrganization: '', azureProject: '', azurePipelineIds: '', azureSecretRef: '' } : {}),
      ...(source === 'loki' ? { lokiEnabled: false, lokiUrl: '', lokiQuery: '', lokiSecretRef: '' } : {}),
      ...(source === 'prometheus' ? { prometheusEnabled: false, prometheusUrl: '', prometheusQuery: '', prometheusSecretRef: '' } : {}),
    }));
  }

  private toEnvironmentInput(draft: EnvironmentDraft): ApplicationEnvironmentWriteInput {
    const splitValues = (value: string) => value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
    const channels: ApplicationEnvironmentWriteInput['notifications']['channels'] = [];
    if (draft.emailTarget.trim()) channels.push({ type: 'EMAIL', target: draft.emailTarget.trim() });
    if (draft.teamsTarget.trim()) channels.push({ type: 'TEAMS', target: draft.teamsTarget.trim() });
    return {
      name: draft.name.trim(), baseUrl: draft.baseUrl.trim(), healthPath: draft.healthPath.trim(),
      metricsPath: draft.metricsPath.trim(), springBootAdminName: draft.springBootAdminName.trim(),
      anomaly: { metricName: draft.metricName.trim(), tag: draft.anomalyTag.trim(), errorThreshold: draft.errorThreshold, windowSeconds: draft.windowSeconds },
      sources: {
        ...(draft.splunkEnabled ? { splunk: { index: draft.splunkIndex.trim(), searchFilter: draft.splunkSearchFilter.trim(), secretRef: draft.splunkSecretRef.trim() } } : {}),
        ...(draft.githubEnabled ? { github: { repo: draft.githubRepo.trim(), secretRef: draft.githubSecretRef.trim() } } : {}),
        ...(draft.azureDevOpsEnabled ? { azureDevOps: { organization: draft.azureOrganization.trim(), project: draft.azureProject.trim(), pipelineIds: splitValues(draft.azurePipelineIds).map(Number).filter(Number.isInteger), secretRef: draft.azureSecretRef.trim() } } : {}),
        ...(draft.lokiEnabled ? { loki: { url: draft.lokiUrl.trim(), query: draft.lokiQuery.trim(), secretRef: draft.lokiSecretRef.trim() } } : {}),
        ...(draft.prometheusEnabled ? { prometheus: { url: draft.prometheusUrl.trim(), query: draft.prometheusQuery.trim(), secretRef: draft.prometheusSecretRef.trim() } } : {}),
      },
      knowledge: { runbookUrls: splitValues(draft.runbookUrls) }, notifications: { channels }, enabled: draft.enabled,
    };
  }

  protected addMetricRule(): void {
    this.applicationModel.update((model) => ({
      ...model,
      metrics: [...model.metrics, { metricKey: '', operator: '>', threshold: 0, unit: '', severity: 'HIGH' }],
    }));
  }

  protected removeMetricRule(index: number): void {
    this.applicationModel.update((model) => ({ ...model, metrics: model.metrics.filter((_, itemIndex) => itemIndex !== index) }));
  }

  protected updateMetricRule(index: number, key: keyof ApplicationMetricRule, event: Event): void {
    const target = event.target as HTMLInputElement | HTMLSelectElement;
    this.applicationModel.update((model) => ({
      ...model,
      metrics: model.metrics.map((metric, itemIndex) => itemIndex === index
        ? { ...metric, [key]: key === 'threshold' ? (target as HTMLInputElement).valueAsNumber : target.value }
        : metric),
    }));
  }

  protected saveApplication(event: SubmitEvent): void {
    event.preventDefault();
    submit(this.applicationForm, async () => {
      const roleId = this.role()?.id;
      if (!roleId || !this.canManageApplications()) return;

      this.submitting.set(true);
      this.formError.set('');
      const input = this.applicationModel();
      const currentApplication = this.editing();
      try {
        if (currentApplication) {
          await this.api.updateApplication(currentApplication.id, input, roleId);
          this.saveNotice.set(`${input.name} was updated.`);
        } else {
          await this.api.createApplication(input, roleId);
          this.saveNotice.set(`${input.name} was registered. Its ID was generated automatically.`);
        }
        this.applications.reload();
        this.formOpen.set(false);
      } catch (error) {
        this.formError.set(this.getErrorMessage(error, 'The application could not be saved.'));
      } finally {
        this.submitting.set(false);
      }
    });
  }

  protected requestDelete(application: ApplicationSummary): void {
    const confirmed = this.document.defaultView?.confirm(
      `Delete ${application.name} from the local mock registry? This cannot be undone in this session.`,
    );
    if (!confirmed) return;

    this.deleteError.set('');
    this.deleteTarget.set(application);
    void this.confirmDelete();
  }

  protected cancelDelete(): void {
    if (!this.deleting()) {
      this.deleteTarget.set(null);
    }
  }

  protected async confirmDelete(): Promise<void> {
    const application = this.deleteTarget();
    const roleId = this.role()?.id;
    if (!application || !roleId || !this.canManageApplications()) return;

    this.deleting.set(true);
    this.deleteError.set('');
    try {
      await this.api.deleteApplication(application.id, roleId);
      this.applications.reload();
      this.deleteTarget.set(null);
      this.saveNotice.set(`${application.name} was deleted from the local mock registry.`);
    } catch (error) {
      this.deleteError.set(this.getErrorMessage(error, 'The application could not be deleted.'));
    } finally {
      this.deleting.set(false);
    }
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return fallback;
  }
}
