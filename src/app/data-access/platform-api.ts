import { httpResource } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  ApplicationDetail,
  ApplicationCreateInput,
  ApplicationEnvironment,
  ApplicationEnvironmentWriteInput,
  ApplicationList,
  ApplicationRegistrationResponse,
  RegistrationDetail,
  RegistrationValidationResponse,
  RegistrationWriteInput,
  SourceTestResult,
  EnvironmentList,
} from './contracts/application';
import { DashboardSummary, IncidentPage } from './contracts/dashboard';
import { IncidentAudit, IncidentDecisionReceipt, IncidentDecisionRequest, IncidentDetail, IncidentInvestigation } from './contracts/incident';
import { environment } from '../../environments/environment';

export interface IncidentQuery {
  status?: string;
  application?: string;
  page?: number;
  size?: number;
}

@Service()
export class PlatformApi {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.platformApiBaseUrl;

  dashboardSummary() {
    return httpResource<DashboardSummary>(() => `${this.apiBaseUrl}/dashboard/summary`);
  }

  applications() {
    return httpResource<ApplicationList>(() => `${this.apiBaseUrl}/applications`);
  }

  environments() {
    return httpResource<EnvironmentList>(() => `${this.apiBaseUrl}/environments`);
  }

  incidents(limit = 5) {
    return this.incidentList(() => ({ page: 0, size: limit }));
  }

  incidentList(query: () => IncidentQuery | undefined) {
    return httpResource<IncidentPage>(() => {
      const filters = query();
      if (!filters) return undefined;
      const params = new URLSearchParams();
      if (filters.status) params.set('status', filters.status);
      if (filters.application) params.set('application', filters.application);
      params.set('page', String(filters.page ?? 0));
      params.set('size', String(filters.size ?? 20));
      return `${this.apiBaseUrl}/incidents?${params.toString()}`;
    });
  }

  incident(incidentId: () => string) {
    return httpResource<IncidentDetail>(() => {
      const id = incidentId();
      return id ? `${this.apiBaseUrl}/incidents/${encodeURIComponent(id)}` : undefined;
    });
  }

  incidentInvestigation(incidentId: () => string) {
    return httpResource<IncidentInvestigation>(() => {
      const id = incidentId();
      return id ? `${this.apiBaseUrl}/incidents/${encodeURIComponent(id)}/investigation` : undefined;
    });
  }

  incidentAudit(incidentId: () => string, roleId: () => string | undefined, enabled: () => boolean) {
    return httpResource<IncidentAudit>(() => {
      const id = incidentId();
      const role = roleId();
      if (!id || !role || !enabled()) return undefined;
      return {
        url: `${this.apiBaseUrl}/incidents/${encodeURIComponent(id)}/audit`,
        headers: { 'X-Mock-Role': role },
      };
    });
  }

  recordIncidentDecision(incidentId: string, input: IncidentDecisionRequest, roleId: string): Promise<IncidentDecisionReceipt> {
    return firstValueFrom(this.http.post<IncidentDecisionReceipt>(
      `${this.apiBaseUrl}/incidents/${encodeURIComponent(incidentId)}/decision`, input,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }

  application(applicationId: () => string) {
    return httpResource<ApplicationDetail>(() => {
      const id = applicationId();
      return id ? `${this.apiBaseUrl}/applications/${encodeURIComponent(id)}` : undefined;
    });
  }

  createRegistration(input: ApplicationCreateInput, roleId: string): Promise<ApplicationRegistrationResponse> {
    return firstValueFrom(
      this.http.post<ApplicationRegistrationResponse>(`${this.apiBaseUrl}/registrations`, {
        application: { name: input.name, description: input.description, ownerTeam: input.ownerTeam, criticality: input.criticality },
        environments: input.environments,
      }, {
        headers: { 'X-Mock-Role': roleId },
      }),
    );
  }

  validateRegistration(input: RegistrationWriteInput, roleId: string): Promise<RegistrationValidationResponse> {
    return firstValueFrom(this.http.post<RegistrationValidationResponse>(`${this.apiBaseUrl}/registrations/validate`, input, {
      headers: { 'X-Mock-Role': roleId },
    }));
  }

  registration(id: string): Promise<RegistrationDetail> {
    return firstValueFrom(this.http.get<RegistrationDetail>(`${this.apiBaseUrl}/registrations/${encodeURIComponent(id)}`));
  }

  updateRegistration(id: string, input: RegistrationWriteInput, roleId: string): Promise<RegistrationDetail> {
    return firstValueFrom(this.http.put<RegistrationDetail>(`${this.apiBaseUrl}/registrations/${encodeURIComponent(id)}`, input, {
      headers: { 'X-Mock-Role': roleId },
    }));
  }

  setApplicationMonitoring(id: string, enabled: boolean, reason: string, roleId: string): Promise<{ applicationId: string; monitoring: 'ACTIVE' | 'PAUSED'; changedAt: string }> {
    return firstValueFrom(this.http.patch<{ applicationId: string; monitoring: 'ACTIVE' | 'PAUSED'; changedAt: string }>(`${this.apiBaseUrl}/applications/${encodeURIComponent(id)}/status`, { enabled, reason }, {
      headers: { 'X-Mock-Role': roleId },
    }));
  }

  testApplicationSource(applicationId: string, environmentId: string, source: string, roleId: string): Promise<SourceTestResult> {
    return firstValueFrom(this.http.request<SourceTestResult>('POST',
      `${this.apiBaseUrl}/applications/${encodeURIComponent(applicationId)}/environments/${encodeURIComponent(environmentId)}/test/${encodeURIComponent(source)}`,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }

  deleteApplication(id: string, roleId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(`${this.apiBaseUrl}/applications/${encodeURIComponent(id)}`, {
        headers: { 'X-Mock-Role': roleId },
      }),
    );
  }

  createApplicationEnvironment(applicationId: string, input: ApplicationEnvironmentWriteInput, roleId: string): Promise<ApplicationEnvironment> {
    return firstValueFrom(this.http.post<ApplicationEnvironment>(
      `${this.apiBaseUrl}/applications/${encodeURIComponent(applicationId)}/environments`, input,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }

  updateApplicationEnvironment(applicationId: string, environmentId: string, input: ApplicationEnvironmentWriteInput, roleId: string): Promise<ApplicationEnvironment> {
    return firstValueFrom(this.http.put<ApplicationEnvironment>(
      `${this.apiBaseUrl}/applications/${encodeURIComponent(applicationId)}/environments/${encodeURIComponent(environmentId)}`, input,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }

  deleteApplicationEnvironment(applicationId: string, environmentId: string, roleId: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(
      `${this.apiBaseUrl}/applications/${encodeURIComponent(applicationId)}/environments/${encodeURIComponent(environmentId)}`,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }
}
