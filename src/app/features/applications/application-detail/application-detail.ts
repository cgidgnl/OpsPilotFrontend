import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PlatformApi } from '../../../data-access/platform-api';
import { ApplicationDetail, ApplicationEnvironment, RegistrationWriteInput, SourceTestResult } from '../../../data-access/contracts/application';
import { MockSessionService } from '../../../core/auth/mock-session.service';
import { PageStateComponent } from '../../../shared/page-state/page-state';

interface ApplicationCheckRow {
  environment: string;
  environmentId: string;
  source: string;
  result: 'OK' | 'FAILED' | 'SKIPPED';
  message: string;
}

@Component({
  selector: 'app-application-detail',
  imports: [DatePipe, PageStateComponent, RouterLink],
  templateUrl: './application-detail.html',
  styleUrl: './application-detail.css',
})
export class ApplicationDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(PlatformApi);
  private readonly session = inject(MockSessionService);
  private readonly routeParams = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  protected readonly applicationId = computed(() => this.routeParams().get('applicationId') ?? '');
  protected readonly application = this.api.application(() => this.applicationId());
  protected readonly applicationIncidents = this.api.incidentList(() => this.application.hasValue()
    ? { application: this.application.value().name, page: 0, size: 20 }
    : undefined);
  protected readonly canCheckConnections = computed(() => {
    const permissions: readonly string[] = this.session.currentRole()?.permissionKeys ?? [];
    return permissions.includes('applications:configure');
  });
  protected readonly checking = signal<string | null>(null);
  protected readonly checks = signal<ApplicationCheckRow[]>([]);
  protected readonly checkError = signal('');

  protected async dryRun(application: ApplicationDetail, environment: ApplicationEnvironment): Promise<void> {
    const roleId = this.session.currentRole()?.id;
    if (!roleId || !this.canCheckConnections()) return;
    const key = this.checkKey(environment.environmentId, 'dry-run');
    this.checking.set(key);
    this.checkError.set('');
    try {
      const { environmentId: _environmentId, ...configuration } = environment;
      void _environmentId;
      const input: RegistrationWriteInput = {
        application: {
          name: application.name,
          description: application.description,
          ownerTeam: application.ownerTeam,
          criticality: application.criticality === 'CRITICAL' || application.criticality === 'HIGH' ? 'HIGH' : 'MEDIUM',
        },
        environments: [configuration],
      };
      const result = await this.api.validateRegistration(input, roleId);
      this.checks.update((rows) => [
        ...rows.filter((row) => row.environmentId !== environment.environmentId),
        ...result.checks.map((check) => ({ ...check, environmentId: environment.environmentId })),
      ]);
    } catch (error) {
      this.checkError.set(this.getErrorMessage(error, 'The configuration dry run could not be completed.'));
    } finally {
      this.checking.set(null);
    }
  }

  protected async testSource(environment: ApplicationEnvironment, source: string): Promise<void> {
    const roleId = this.session.currentRole()?.id;
    const applicationId = this.applicationId();
    if (!roleId || !applicationId || !this.canCheckConnections()) return;
    const key = this.checkKey(environment.environmentId, source);
    this.checking.set(key);
    this.checkError.set('');
    try {
      const result: SourceTestResult = await this.api.testApplicationSource(applicationId, environment.environmentId, source, roleId);
      this.upsertCheck(environment, result);
    } catch (error) {
      this.upsertCheck(environment, {
        source,
        result: 'FAILED',
        message: this.getErrorMessage(error, 'Connection test failed.'),
        checkedAt: new Date().toISOString(),
      });
    } finally {
      this.checking.set(null);
    }
  }

  protected checkKey(environmentId: string, source: string): string {
    return `${environmentId}:${source}`;
  }

  protected checksForEnvironment(environmentId: string): ApplicationCheckRow[] {
    return this.checks().filter((check) => check.environmentId === environmentId);
  }

  protected checkLabel(source: string): string {
    if (source === 'azure-devops' || source === 'azureDevOps') return 'Azure DevOps';
    if (source === 'github') return 'GitHub';
    return source.charAt(0).toUpperCase() + source.slice(1);
  }

  protected environmentLabel(name: string): string {
    return name.toLowerCase() === 'prod' ? 'Production' : name;
  }

  protected notificationSummary(environment: ApplicationEnvironment): string {
    const channels = environment.notifications.channels;
    return channels.length ? channels.map((channel) => `${channel.type}: ${channel.target}`).join(' · ') : 'None configured';
  }

  private upsertCheck(environment: ApplicationEnvironment, result: SourceTestResult): void {
    this.checks.update((rows) => [
      ...rows.filter((row) => !(row.environmentId === environment.environmentId && row.source === result.source)),
      { environment: environment.name, environmentId: environment.environmentId, source: result.source, result: result.result, message: result.message },
    ]);
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
      ? error.error.message
      : fallback;
  }
}
