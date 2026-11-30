import { httpResource } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  ApplicationDetail,
  ApplicationList,
  ApplicationSummary,
  ApplicationWriteInput,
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

  createApplication(input: ApplicationWriteInput, roleId: string): Promise<ApplicationSummary> {
    return firstValueFrom(
      this.http.post<ApplicationSummary>(`${MOCK_API_BASE_URL}/applications`, input, {
        headers: { 'X-Mock-Role': roleId },
      }),
    );
  }

  updateApplication(id: string, input: ApplicationWriteInput, roleId: string): Promise<ApplicationSummary> {
    return firstValueFrom(
      this.http.put<ApplicationSummary>(`${MOCK_API_BASE_URL}/applications/${encodeURIComponent(id)}`, input, {
        headers: { 'X-Mock-Role': roleId },
      }),
    );
  }

  deleteApplication(id: string, roleId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(`${MOCK_API_BASE_URL}/applications/${encodeURIComponent(id)}`, {
        headers: { 'X-Mock-Role': roleId },
      }),
    );
  }
}
