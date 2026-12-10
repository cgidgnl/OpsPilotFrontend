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

const MOCK_API_BASE_URL = 'http://127.0.0.1:4301/api/v1';

@Service()
export class PlatformApi {
  private readonly http = inject(HttpClient);

  dashboardSummary() {
    return httpResource<DashboardSummary>(() => `${MOCK_API_BASE_URL}/dashboard/summary`);
  }

  applications() {
    return httpResource<ApplicationList>(() => `${MOCK_API_BASE_URL}/applications`);
  }

  environments() {
    return httpResource<EnvironmentList>(() => `${MOCK_API_BASE_URL}/environments`);
  }

  incidents(limit = 5) {
    return httpResource<IncidentPage>(() => `${MOCK_API_BASE_URL}/incidents?limit=${limit}`);
  }

  application(applicationId: () => string) {
    return httpResource<ApplicationDetail>(() => {
      const id = applicationId();
      return id ? `${MOCK_API_BASE_URL}/applications/${encodeURIComponent(id)}` : undefined;
    });
  }

  createRegistration(input: ApplicationCreateInput, roleId: string): Promise<ApplicationRegistrationResponse> {
    return firstValueFrom(
      this.http.post<ApplicationRegistrationResponse>(`${MOCK_API_BASE_URL}/registrations`, {
        application: { name: input.name, description: input.description, ownerTeam: input.ownerTeam, runbookUrl: input.runbookUrl, criticality: input.criticality },
        environments: input.environments,
      }, {
        headers: { 'X-Mock-Role': roleId },
      }),
    );
  }

  validateRegistration(input: RegistrationWriteInput, roleId: string): Promise<RegistrationValidationResponse> {
    return firstValueFrom(this.http.post<RegistrationValidationResponse>(`${MOCK_API_BASE_URL}/registrations/validate`, input, {
      headers: { 'X-Mock-Role': roleId },
    }));
  }

  registration(id: string): Promise<RegistrationDetail> {
    return firstValueFrom(this.http.get<RegistrationDetail>(`${MOCK_API_BASE_URL}/registrations/${encodeURIComponent(id)}`));
  }

  updateRegistration(id: string, input: RegistrationWriteInput, roleId: string): Promise<RegistrationDetail> {
    return firstValueFrom(this.http.put<RegistrationDetail>(`${MOCK_API_BASE_URL}/registrations/${encodeURIComponent(id)}`, input, {
      headers: { 'X-Mock-Role': roleId },
    }));
  }

  setApplicationMonitoring(id: string, enabled: boolean, reason: string, roleId: string): Promise<{ applicationId: string; monitoring: 'ACTIVE' | 'PAUSED'; changedAt: string }> {
    return firstValueFrom(this.http.patch<{ applicationId: string; monitoring: 'ACTIVE' | 'PAUSED'; changedAt: string }>(`${MOCK_API_BASE_URL}/applications/${encodeURIComponent(id)}/status`, { enabled, reason }, {
      headers: { 'X-Mock-Role': roleId },
    }));
  }

  testApplicationSource(applicationId: string, environmentId: string, source: string, roleId: string): Promise<SourceTestResult> {
    return firstValueFrom(this.http.request<SourceTestResult>('POST',
      `${MOCK_API_BASE_URL}/applications/${encodeURIComponent(applicationId)}/environments/${encodeURIComponent(environmentId)}/test/${encodeURIComponent(source)}`,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }

  deleteApplication(id: string, roleId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(`${MOCK_API_BASE_URL}/applications/${encodeURIComponent(id)}`, {
        headers: { 'X-Mock-Role': roleId },
      }),
    );
  }

  createApplicationEnvironment(applicationId: string, input: ApplicationEnvironmentWriteInput, roleId: string): Promise<ApplicationEnvironment> {
    return firstValueFrom(this.http.post<ApplicationEnvironment>(
      `${MOCK_API_BASE_URL}/applications/${encodeURIComponent(applicationId)}/environments`, input,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }

  updateApplicationEnvironment(applicationId: string, environmentId: string, input: ApplicationEnvironmentWriteInput, roleId: string): Promise<ApplicationEnvironment> {
    return firstValueFrom(this.http.put<ApplicationEnvironment>(
      `${MOCK_API_BASE_URL}/applications/${encodeURIComponent(applicationId)}/environments/${encodeURIComponent(environmentId)}`, input,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }

  deleteApplicationEnvironment(applicationId: string, environmentId: string, roleId: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(
      `${MOCK_API_BASE_URL}/applications/${encodeURIComponent(applicationId)}/environments/${encodeURIComponent(environmentId)}`,
      { headers: { 'X-Mock-Role': roleId } },
    ));
  }
}
