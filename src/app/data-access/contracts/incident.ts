export interface IncidentDetail {
  id: string;
  application: string;
  environment: string;
  type: string;
  status: string;
  openedAt: string;
  eventCount: number;
  stage: 'DETECTED' | 'COLLECTING' | 'INDEXING' | 'INVESTIGATING' | 'AWAITING_REVIEW' | 'DECIDED';
  sourcesRead: string[];
  sourcesFailed: string[];
}

export interface IncidentInvestigation {
  incidentId: string;
  status: 'NOT_STARTED' | 'RUNNING' | 'COMPLETED';
  likelyCause: string | null;
  confidence: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  evidence: Array<{
    id: string;
    source: string;
    summary: string;
    link: string | null;
  }>;
  recommendedAction: string | null;
  unknowns: string[];
  completedAt: string | null;
}

export type IncidentDecisionValue = 'ACCEPTED' | 'REJECTED' | 'NEEDS_MORE_INFO';

export interface IncidentDecisionRequest {
  decision: IncidentDecisionValue;
  comment: string;
}

export interface IncidentDecisionReceipt {
  decisionId: string;
  incidentId: string;
  decision: IncidentDecisionValue;
  decidedBy: string;
  decidedAt: string;
}

export interface IncidentAuditEntry {
  type: string;
  at: string;
  channel?: string;
  target?: string;
  by?: string;
  decision?: IncidentDecisionValue;
  comment?: string;
}

export interface IncidentAudit {
  incidentId: string;
  entries: IncidentAuditEntry[];
}
