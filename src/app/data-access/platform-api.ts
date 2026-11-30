import { httpResource } from '@angular/common/http';
import { Service } from '@angular/core';
import { ApplicationDetail, ApplicationList, EnvironmentList } from './contracts/application';
import { DashboardSummary, IncidentPage } from './contracts/dashboard';

const MOCK_API_BASE_URL = 'http://127.0.0.1:4301/api/v1';

@Service()
export class PlatformApi {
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
}
