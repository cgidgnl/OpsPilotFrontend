export interface DashboardSummary {
  generatedAt: string;
  incidentCounts: {
    open: number;
    investigating: number;
    awaitingApproval: number;
  };
  applicationCounts: {
    healthy: number;
    degraded: number;
    unavailable: number;
  };
  sourceHealth: Array<{
    source: string;
    status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE';
    lastUpdatedAt: string;
    message: string | null;
  }>;
  recentDeployments: Array<{
    deploymentId: string;
    applicationId: string;
    applicationName: string;
    environment: string;
    version: string;
    status: 'SUCCEEDED' | 'FAILED' | 'RUNNING';
    deployedAt: string;
  }>;
}

export interface IncidentPage {
  items: Array<{
    id: string;
    application: string;
    environment: string;
    type: string;
    status: string;
    openedAt: string;
    eventCount: number;
    summary: string;
  }>;
  page: number;
  size: number;
  total: number;
}
