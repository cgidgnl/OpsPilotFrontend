export type ApplicationHealth = 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE';

export interface ApplicationSummary {
  id: string;
  name: string;
  description: string;
  ownerTeam: string;
  runbookUrl: string;
  metrics: ApplicationMetricRule[];
  createdAt: string;
  criticality: 'CRITICAL' | 'HIGH' | 'STANDARD';
  healthStatus: ApplicationHealth;
  environmentIds: string[];
  openIncidentCount: number;
  lastTelemetryAt: string | null;
  latestDeployment: {
    deploymentId: string;
    version: string;
    environment: string;
    status: 'SUCCEEDED' | 'FAILED' | 'RUNNING';
    deployedAt: string;
  } | null;
}

export interface ApplicationMetricRule {
  metricKey: string;
  operator: '>' | '>=' | '<' | '<=';
  threshold: number;
  unit: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface ApplicationWriteInput {
  name: string;
  description: string;
  ownerTeam: string;
  runbookUrl: string;
  metrics: ApplicationMetricRule[];
}

export interface ApplicationList {
  items: ApplicationSummary[];
  generatedAt: string;
}

export interface EnvironmentList {
  items: Array<{
    environmentId: string;
    name: string;
    description: string;
    applicationCount: number;
    status: 'ACTIVE' | 'DEGRADED';
  }>;
}

export interface ApplicationDetail extends ApplicationSummary {
  environments: Array<{
    environmentId: string;
    name: string;
    description: string;
    status: 'ACTIVE' | 'DEGRADED';
  }>;
  relatedIncidents: Array<{
    incidentId: string;
    title: string;
    severity: string;
    status: string;
    environment: string;
    updatedAt: string;
  }>;
}
