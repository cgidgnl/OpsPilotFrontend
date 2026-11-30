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
    incidentId: string;
    title: string;
    severity: string;
    status: string;
    application: string;
    applicationId: string;
    environment: string;
    createdAt: string;
    updatedAt: string;
    investigationStatus: string | null;
  }>;
  page: { limit: number; hasMore: boolean; nextCursor: string | null };
}
