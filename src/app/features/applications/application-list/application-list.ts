import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe, DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, maxLength, pattern, required, submit } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { ApplicationHealth, ApplicationMetricRule, ApplicationSummary, ApplicationWriteInput } from '../../../data-access/contracts/application';
import { PlatformApi } from '../../../data-access/platform-api';
import { MockSessionService } from '../../../core/auth/mock-session.service';
import { PageStateComponent } from '../../../shared/page-state/page-state';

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
    if (this.formOpen() && !this.submitting()) {
      event.preventDefault();
      this.closeForm();
    }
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
