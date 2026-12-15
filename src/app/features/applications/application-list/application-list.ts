import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, maxLength, min, pattern, required, submit } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { ApplicationEnvironment, ApplicationEnvironmentWriteInput, ApplicationHealth, ApplicationRegistrationResponse, ApplicationSummary, ApplicationWriteInput, RegistrationValidationResponse, RegistrationWriteInput, SourceTestResult } from '../../../data-access/contracts/application';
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
  emailTarget: string; teamsTarget: string; enabled: boolean;
}

const emptyEnvironmentDraft = (): EnvironmentDraft => ({
  name: 'prod', baseUrl: '', healthPath: '/actuator/health', metricsPath: '/actuator/prometheus', springBootAdminName: '',
  metricName: 'logback.events', anomalyTag: 'level:error', errorThreshold: 3, windowSeconds: 120,
  splunkEnabled: false, githubEnabled: false, azureDevOpsEnabled: false, lokiEnabled: false, prometheusEnabled: false,
  splunkIndex: '', splunkSearchFilter: '', splunkSecretRef: '', githubRepo: '', githubSecretRef: '',
  azureOrganization: '', azureProject: '', azurePipelineIds: '', azureSecretRef: '',
  lokiUrl: '', lokiQuery: '', lokiSecretRef: '', prometheusUrl: '', prometheusQuery: '', prometheusSecretRef: '',
  emailTarget: '', teamsTarget: '', enabled: true,
});

type DataSourceType = 'splunk' | 'github' | 'azureDevOps' | 'loki' | 'prometheus';
const DATA_SOURCE_ADD_ENABLED: Record<DataSourceType, boolean> = {
  splunk: true,
  github: true,
  azureDevOps: true,
  loki: false,
  prometheus: false,
};
type DeleteRequest =
  | { kind: 'application'; application: ApplicationSummary }
  | { kind: 'environment'; application: ApplicationSummary; environment: ApplicationEnvironment }
  | { kind: 'registration-environment'; index: number; environmentName: string }
  | { kind: 'source'; source: DataSourceType; environmentName: string };

@Component({
  selector: 'app-application-list',
  imports: [DatePipe, FormField, PageStateComponent, RouterLink],
  templateUrl: './application-list.html',
  styleUrl: './application-list.css',
  host: { '(document:keydown.escape)': 'onEscape($event)' },
})
export class ApplicationListPage {
  private readonly api = inject(PlatformApi);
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
  protected readonly pendingDelete = signal<DeleteRequest | null>(null);
  protected readonly deleteConfirmationText = signal('');
  protected readonly submitting = signal(false);
  protected readonly loadingRegistration = signal(false);
  protected readonly registrationLoadFailed = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deleteInProgress = computed(() => this.deleting() || this.environmentDeleting() !== '');
  protected readonly requiresDeletePhrase = computed(() => this.pendingDelete()?.kind === 'application');
  protected readonly formError = signal('');
  protected readonly deleteError = signal('');
  protected readonly saveNotice = signal('');
  protected readonly registrationResult = signal<ApplicationRegistrationResponse | null>(null);
  protected readonly registrationValidation = signal<RegistrationValidationResponse | null>(null);
  protected readonly validatingRegistration = signal(false);
  protected readonly testingSource = signal('');
  protected readonly sourceTestResults = signal<Record<string, SourceTestResult>>({});
  protected readonly registrationChecks = computed(() => Object.entries(this.registrationResult()?.checks ?? {})
    .map(([name, status]) => ({ name, status })));
  protected readonly registrationEnvironments = signal<ApplicationEnvironmentWriteInput[]>([]);
  protected readonly registrationEnvironmentMode = signal(false);
  protected readonly registrationEnvironmentIndex = signal<number | null>(null);
  protected readonly environmentTarget = signal<ApplicationSummary | null>(null);
  protected readonly environmentEntries = signal<ApplicationEnvironment[]>([]);
  protected readonly selectedEnvironmentId = signal<string | null>(null);
  protected readonly selectedEnvironment = computed(() =>
    this.environmentEntries().find((environment) => environment.environmentId === this.selectedEnvironmentId()) ?? null,
  );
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
    criticality: 'MEDIUM',
  });
  protected readonly applicationForm = form(this.applicationModel, (schema) => {
    required(schema.name, { message: 'Application name is required.' });
    maxLength(schema.name, 100, { message: 'Application name must be 100 characters or fewer.' });
    pattern(schema.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: 'Use lowercase letters, numbers, and single hyphens, such as loans-service.',
    });
    required(schema.description, { message: 'Description is required.' });
    maxLength(schema.description, 500, { message: 'Description must be 500 characters or fewer.' });
    required(schema.ownerTeam, { message: 'Owner team is required.' });
    maxLength(schema.ownerTeam, 120, { message: 'Owner team must be 120 characters or fewer.' });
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
    this.loadingRegistration.set(false);
    this.registrationLoadFailed.set(false);
    this.editing.set(null);
    this.formError.set('');
    this.saveNotice.set('');
    this.registrationResult.set(null);
    this.registrationValidation.set(null);
    this.applicationModel.set({ name: '', description: '', ownerTeam: '', criticality: 'MEDIUM' });
    this.registrationEnvironments.set([]);
    this.formOpen.set(true);
  }

  protected async openEditForm(application: ApplicationSummary): Promise<void> {
    this.editing.set(application);
    this.formError.set('');
    this.saveNotice.set('');
    this.registrationResult.set(null);
    this.registrationValidation.set(null);
    this.registrationEnvironments.set([]);
    this.applicationModel.set({ name: application.name, description: application.description, ownerTeam: application.ownerTeam, criticality: application.criticality === 'HIGH' || application.criticality === 'CRITICAL' ? 'HIGH' : 'MEDIUM' });
    this.loadingRegistration.set(true);
    this.registrationLoadFailed.set(false);
    this.formError.set('Loading complete registration…');
    this.formOpen.set(true);
    try {
      const registration = await this.api.registration(application.id);
      this.applicationModel.set(registration.application);
      this.registrationEnvironments.set(registration.environments.map((environment) => {
        const { id, ...configuration } = environment;
        void id;
        return configuration;
      }));
      this.formError.set('');
    } catch (error) {
      this.registrationLoadFailed.set(true);
      this.formError.set(this.getErrorMessage(error, 'The full registration could not be loaded.'));
    } finally {
      this.loadingRegistration.set(false);
    }
  }

  protected closeForm(): void {
    if (!this.submitting() && !this.loadingRegistration()) {
      this.formOpen.set(false);
    }
  }

  protected onEscape(event: Event): void {
    if (this.pendingDelete()) {
      event.preventDefault();
      this.cancelDelete();
      return;
    }
    if (this.environmentTarget()) {
      event.preventDefault();
      if (this.registrationEnvironmentMode() && !this.environmentSubmitting()) this.closeEnvironments();
      else if (this.environmentEditorOpen() && !this.environmentSubmitting()) this.environmentEditorOpen.set(false);
      else if (!this.environmentSubmitting()) this.closeEnvironments();
      return;
    }
    if (this.formOpen() && !this.submitting() && !this.loadingRegistration()) {
      event.preventDefault();
      this.closeForm();
    }
  }

  protected openEnvironments(application: ApplicationSummary): void {
    this.registrationEnvironmentMode.set(false);
    this.environmentTarget.set(application);
    this.environmentEntries.set(application.environments ?? []);
    this.selectedEnvironmentId.set(application.environments?.[0]?.environmentId ?? null);
    this.environmentEditorOpen.set(false);
    this.environmentError.set('');
  }

  protected toggleEnvironmentDetails(environment: ApplicationEnvironment): void {
    this.selectedEnvironmentId.update((current) => current === environment.environmentId ? null : environment.environmentId);
  }

  protected closeEnvironments(): void {
    if (!this.environmentSubmitting()) {
      this.environmentTarget.set(null);
      this.selectedEnvironmentId.set(null);
      this.registrationEnvironmentMode.set(false);
      this.registrationEnvironmentIndex.set(null);
    }
  }

  protected openRegistrationEnvironmentForm(index?: number): void {
    if (index === undefined && this.registrationEnvironments().length > 0) return;
    this.registrationEnvironmentMode.set(true);
    this.registrationEnvironmentIndex.set(index ?? null);
    this.editingEnvironment.set(null);
    this.environmentError.set('');
    this.environmentEntries.set([]);
    const existing = index === undefined ? undefined : this.registrationEnvironments()[index];
    this.environmentModel.set(existing ? this.toEnvironmentDraft(existing) : emptyEnvironmentDraft());
    this.environmentTarget.set(this.registrationApplicationSummary());
    this.environmentEditorOpen.set(true);
  }

  private registrationApplicationSummary(): ApplicationSummary {
    const input = this.applicationModel();
    return {
      id: 'application-registration-draft', name: input.name.trim() || 'New application',
      description: input.description, ownerTeam: input.ownerTeam,
      environments: [], createdAt: '', criticality: 'STANDARD', healthStatus: 'UNAVAILABLE',
      monitoring: 'ACTIVE',
      environmentIds: [], openIncidentCount: 0, lastTelemetryAt: null, latestDeployment: null,
    };
  }

  protected openEnvironmentForm(environment?: ApplicationEnvironment): void {
    if (!environment && this.environmentEntries().length > 0) return;
    this.editingEnvironment.set(environment ?? null);
    this.environmentError.set('');
    this.environmentModel.set(environment ? this.toEnvironmentDraft(environment) : emptyEnvironmentDraft());
    this.environmentEditorOpen.set(true);
  }

  protected closeEnvironmentForm(): void {
    if (this.environmentSubmitting()) return;
    if (this.registrationEnvironmentMode()) this.closeEnvironments();
    else this.environmentEditorOpen.set(false);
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
        if (this.registrationEnvironmentMode()) {
          const index = this.registrationEnvironmentIndex();
          this.registrationEnvironments.update((items) => index === null
            ? [...items, input]
            : items.map((item, itemIndex) => itemIndex === index ? input : item));
          this.environmentTarget.set(null);
          this.environmentEditorOpen.set(false);
          this.registrationEnvironmentMode.set(false);
          this.registrationEnvironmentIndex.set(null);
          this.saveNotice.set(`${this.environmentLabel(input.name)} environment ${index === null ? 'added to' : 'updated in'} the application registration form.`);
          return;
        }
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
        this.saveNotice.set(`${this.environmentLabel(saved.name)} environment ${current ? 'updated' : 'added'} for ${application.name}.`);
      } catch (error) {
        this.environmentError.set(this.getErrorMessage(error, 'The environment could not be saved.'));
      } finally {
        this.environmentSubmitting.set(false);
      }
    });
  }

  protected async deleteEnvironment(environment: ApplicationEnvironment): Promise<void> {
    const application = this.environmentTarget();
    if (!application || !this.canManageApplications()) return;
    this.environmentError.set('');
    this.pendingDelete.set({ kind: 'environment', application, environment });
    this.deleteConfirmationText.set('');
  }

  protected requestDeleteRegistrationEnvironment(index: number): void {
    const environment = this.registrationEnvironments()[index];
    if (!environment) return;
    this.deleteConfirmationText.set('');
    this.pendingDelete.set({ kind: 'registration-environment', index, environmentName: this.environmentLabel(environment.name) });
  }

  private toEnvironmentDraft(environment: ApplicationEnvironmentWriteInput): EnvironmentDraft {
    const channels = environment.notifications.channels;
    const splunk = environment.sources.splunk;
    const github = environment.sources.github;
    const azureDevOps = environment.sources.azureDevOps;
    const loki = environment.sources.loki;
    const prometheus = environment.sources.prometheus;
    return {
      ...emptyEnvironmentDraft(), name: 'prod', baseUrl: environment.baseUrl,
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
      emailTarget: channels.find((channel) => channel.type === 'EMAIL')?.target ?? '',
      teamsTarget: channels.find((channel) => channel.type === 'TEAMS')?.target ?? '', enabled: environment.enabled,
    };
  }

  protected addDataSource(source: DataSourceType): void {
    if (!DATA_SOURCE_ADD_ENABLED[source]) return;
    this.environmentModel.update((draft) => ({
      ...draft,
      ...(source === 'splunk' ? { splunkEnabled: true } : {}),
      ...(source === 'github' ? { githubEnabled: true } : {}),
      ...(source === 'azureDevOps' ? { azureDevOpsEnabled: true } : {}),
      ...(source === 'loki' ? { lokiEnabled: true } : {}),
      ...(source === 'prometheus' ? { prometheusEnabled: true } : {}),
    }));
  }

  protected canAddDataSource(source: DataSourceType): boolean {
    return DATA_SOURCE_ADD_ENABLED[source];
  }

  protected environmentLabel(name: string): string {
    return name.toLowerCase() === 'prod' ? 'Production' : name;
  }

  protected notificationSummary(environment: ApplicationEnvironment): string {
    const channels = environment.notifications.channels;
    return channels.length ? channels.map((channel) => `${channel.type}: ${channel.target}`).join(' · ') : 'None configured';
  }

  protected removeDataSource(source: DataSourceType): void {
    this.environmentError.set('');
    this.pendingDelete.set({ kind: 'source', source, environmentName: this.environmentModel().name });
    this.deleteConfirmationText.set('');
  }

  private applyRemoveDataSource(source: DataSourceType): void {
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
      name: 'prod', baseUrl: draft.baseUrl.trim(), healthPath: draft.healthPath.trim(),
      metricsPath: draft.metricsPath.trim(), springBootAdminName: draft.springBootAdminName.trim(),
      anomaly: { metricName: draft.metricName.trim(), tag: draft.anomalyTag.trim(), errorThreshold: draft.errorThreshold, windowSeconds: draft.windowSeconds },
      sources: {
        ...(draft.splunkEnabled ? { splunk: { index: draft.splunkIndex.trim(), searchFilter: draft.splunkSearchFilter.trim(), secretRef: draft.splunkSecretRef.trim() } } : {}),
        ...(draft.githubEnabled ? { github: { repo: draft.githubRepo.trim(), secretRef: draft.githubSecretRef.trim() } } : {}),
        ...(draft.azureDevOpsEnabled ? { azureDevOps: { organization: draft.azureOrganization.trim(), project: draft.azureProject.trim(), pipelineIds: splitValues(draft.azurePipelineIds).map(Number).filter(Number.isInteger), secretRef: draft.azureSecretRef.trim() } } : {}),
        ...(draft.lokiEnabled ? { loki: { url: draft.lokiUrl.trim(), query: draft.lokiQuery.trim(), secretRef: draft.lokiSecretRef.trim() } } : {}),
        ...(draft.prometheusEnabled ? { prometheus: { url: draft.prometheusUrl.trim(), query: draft.prometheusQuery.trim(), secretRef: draft.prometheusSecretRef.trim() } } : {}),
      },
      notifications: { channels }, enabled: draft.enabled,
    };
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
          const registration: RegistrationWriteInput = {
            application: { ...input },
            environments: this.registrationEnvironments(),
          };
          await this.api.updateRegistration(currentApplication.id, registration, roleId);
          this.saveNotice.set(`${input.name} was updated.`);
        } else {
          if (this.registrationEnvironments().length === 0) {
            this.formError.set('Add at least one environment before registering the application.');
            return;
          }
          const result = await this.api.createRegistration({ ...input, environments: this.registrationEnvironments() }, roleId);
          this.registrationResult.set(result);
          this.saveNotice.set(`${input.name} was registered successfully.`);
        }
        this.applications.reload();
        this.environments.reload();
        this.formOpen.set(false);
      } catch (error) {
        this.formError.set(this.getErrorMessage(error, 'The application could not be saved.'));
      } finally {
        this.submitting.set(false);
      }
    });
  }

  protected async validateRegistration(): Promise<void> {
    const roleId = this.role()?.id;
    if (!roleId || !this.canManageApplications()) return;
    this.validatingRegistration.set(true);
    this.formError.set('');
    try {
      if (this.registrationEnvironments().length === 0) {
        this.formError.set('Add at least one environment before validating the registration.');
        return;
      }
      const input: RegistrationWriteInput = { application: this.applicationModel(), environments: this.registrationEnvironments() };
      this.registrationValidation.set(await this.api.validateRegistration(input, roleId));
    } catch (error) {
      this.formError.set(this.getErrorMessage(error, 'The registration dry run could not be completed.'));
    } finally {
      this.validatingRegistration.set(false);
    }
  }

  protected async toggleMonitoring(application: ApplicationSummary): Promise<void> {
    const roleId = this.role()?.id;
    if (!roleId || !this.canManageApplications()) return;
    this.testingSource.set(`status:${application.id}`);
    try {
      await this.api.setApplicationMonitoring(application.id, application.monitoring === 'PAUSED', 'Changed from the applications registry', roleId);
      this.applications.reload();
      this.saveNotice.set(`${application.name} monitoring ${application.monitoring === 'PAUSED' ? 'resumed' : 'paused'}.`);
    } catch (error) {
      this.saveNotice.set(this.getErrorMessage(error, 'Monitoring status could not be changed.'));
    } finally {
      this.testingSource.set('');
    }
  }

  protected async testSource(application: ApplicationSummary, environment: ApplicationEnvironment, source: string): Promise<void> {
    const roleId = this.role()?.id;
    if (!roleId || !this.canManageApplications()) return;
    const key = `${environment.environmentId}:${source}`;
    this.testingSource.set(key);
    try {
      const result = await this.api.testApplicationSource(application.id, environment.environmentId, source, roleId);
      this.sourceTestResults.update((results) => ({ ...results, [key]: result }));
    } catch (error) {
      this.sourceTestResults.update((results) => ({ ...results, [key]: { source, result: 'FAILED', message: this.getErrorMessage(error, 'Connection test failed.'), checkedAt: new Date().toISOString() } }));
    } finally {
      this.testingSource.set('');
    }
  }

  protected sourceTestKey(environment: ApplicationEnvironment, source: string): string {
    return `${environment.environmentId}:${source}`;
  }

  protected testSourceForEnvironment(environment: ApplicationEnvironment, source: string): void {
    const application = this.environmentTarget();
    if (application) void this.testSource(application, environment, source);
  }

  protected requestDelete(application: ApplicationSummary): void {
    this.deleteError.set('');
    this.deleteConfirmationText.set('');
    this.pendingDelete.set({ kind: 'application', application });
  }

  protected cancelDelete(): void {
    if (!this.deleteInProgress()) {
      this.pendingDelete.set(null);
      this.deleteConfirmationText.set('');
    }
  }

  protected updateDeleteConfirmation(event: Event): void {
    this.deleteConfirmationText.set((event.target as HTMLInputElement).value);
  }

  protected deleteDialogTitle(): string {
    switch (this.pendingDelete()?.kind) {
      case 'application': return 'Delete application?';
      case 'environment': return 'Delete environment?';
      case 'registration-environment': return 'Remove environment from registration?';
      case 'source': return 'Delete data source?';
      default: return 'Confirm deletion';
    }
  }

  protected deleteDialogMessage(): string {
    const request = this.pendingDelete();
    if (!request) return '';
    if (request.kind === 'application') {
      return `This will remove ${request.application.name} and all of its environment configurations from the running mock registry. This cannot be undone until the mock server restarts.`;
    }
    if (request.kind === 'environment') {
      return `This will remove the ${request.environment.name} environment, including its endpoint, incident, source, runbook, and notification settings, from ${request.application.name}. This cannot be undone until the mock server restarts.`;
    }
    if (request.kind === 'registration-environment') {
      return `This removes ${request.environmentName} from the new application draft. It has not been saved to the mock API yet.`;
    }
    return `This removes the ${this.sourceLabel(request.source)} configuration from ${request.environmentName || 'this environment'} in the current form. It will be applied when you save the environment; cancel the environment form to discard this change.`;
  }

  protected sourceLabel(source: string): string {
    if (source === 'azure-devops' || source === 'azureDevOps') return 'Azure DevOps';
    if (source === 'github') return 'GitHub';
    return source.charAt(0).toUpperCase() + source.slice(1);
  }

  protected async confirmDelete(): Promise<void> {
    const request = this.pendingDelete();
    const roleId = this.role()?.id;
    if (!request || !roleId || !this.canManageApplications() || this.deleteInProgress()) return;
    if (request.kind === 'application' && this.deleteConfirmationText() !== 'delete') return;

    try {
      if (request.kind === 'application') {
        this.deleting.set(true);
        this.deleteError.set('');
        await this.api.deleteApplication(request.application.id, roleId);
        this.applications.reload();
        this.environments.reload();
        this.saveNotice.set(`${request.application.name} was deleted from the local mock registry.`);
      } else if (request.kind === 'environment') {
        this.environmentDeleting.set(request.environment.environmentId);
        this.environmentError.set('');
        await this.api.deleteApplicationEnvironment(request.application.id, request.environment.environmentId, roleId);
        this.environmentEntries.update((items) => items.filter((item) => item.environmentId !== request.environment.environmentId));
        this.selectedEnvironmentId.set(null);
        this.applications.reload();
        this.environments.reload();
        this.saveNotice.set(`${request.environment.name} environment was deleted from ${request.application.name}.`);
      } else if (request.kind === 'registration-environment') {
        this.registrationEnvironments.update((items) => items.filter((_, index) => index !== request.index));
        this.saveNotice.set(`${request.environmentName} was removed from the application registration draft.`);
      } else {
        this.applyRemoveDataSource(request.source);
        this.saveNotice.set(`${this.sourceLabel(request.source)} source removed from the environment form. Save the environment to apply this change.`);
      }
      this.pendingDelete.set(null);
      this.deleteConfirmationText.set('');
    } catch (error) {
      if (request.kind === 'application') {
        this.deleteError.set(this.getErrorMessage(error, 'The application could not be deleted.'));
      } else {
        this.environmentError.set(this.getErrorMessage(error, request.kind === 'environment' ? 'The environment could not be deleted.' : 'The source could not be removed.'));
      }
    } finally {
      this.deleting.set(false);
      this.environmentDeleting.set('');
    }
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return fallback;
  }
}
