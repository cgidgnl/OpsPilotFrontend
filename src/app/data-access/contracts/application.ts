export type ApplicationHealth = 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE';

export interface ApplicationSummary {
  id: string;
  name: string;
  description: string;
  ownerTeam: string;
  runbookUrl: string;
  environments: ApplicationEnvironment[];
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

export interface ApplicationWriteInput {
  name: string;
  description: string;
  ownerTeam: string;
  runbookUrl: string;
}

export interface ApplicationEnvironment {
  environmentId: string;
  name: string;
  baseUrl: string;
  healthPath: string;
  metricsPath: string;
  springBootAdminName: string;
  anomaly: { metricName: string; tag: string; errorThreshold: number; windowSeconds: number };
  sources: {
    splunk?: { index: string; searchFilter: string; secretRef: string };
    github?: { repo: string; secretRef: string };
    azureDevOps?: { organization: string; project: string; pipelineIds: number[]; secretRef: string };
    loki?: { url: string; query: string; secretRef: string };
    prometheus?: { url: string; query: string; secretRef: string };
  };
  knowledge: { runbookUrls: string[] };
  notifications: { channels: Array<{ type: 'EMAIL' | 'TEAMS'; target: string }> };
  enabled: boolean;
}

export type ApplicationEnvironmentWriteInput = Omit<ApplicationEnvironment, 'environmentId'>;
export interface ApplicationCreateInput extends ApplicationWriteInput {
  environments: ApplicationEnvironmentWriteInput[];
}

export interface ApplicationRegistrationResponse {
  applicationId: string;
  environments: Array<{ id: string; name: string }>;
  checks: Record<string, string>;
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
  environmentSummaries: Array<{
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
