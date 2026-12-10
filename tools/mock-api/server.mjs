import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const fixturesDirectory = join(currentDirectory, '../../docs/frontend/mock-api/fixtures');
const allowedOrigins = new Set(['http://localhost:4200', 'http://127.0.0.1:4200']);
const maxRequestBytes = 64 * 1024;

const fixtureFiles = {
  dashboard: 'dashboard-summary.json',
  applications: 'applications.json',
  environments: 'environments.json',
  incidents: 'incident-list.json',
  incidentDetail: 'incident-detail.json',
  forbidden: 'error-forbidden.json',
  validation: 'error-validation.json',
  conflict: 'error-conflict.json',
  service: 'error-service.json',
};

const fixtures = Object.fromEntries(
  await Promise.all(
    Object.entries(fixtureFiles).map(async ([name, fileName]) => {
      const contents = await readFile(join(fixturesDirectory, fileName), 'utf8');
      return [name, JSON.parse(contents)];
    }),
  ),
);

const decisionsByIncident = new Map();
const idempotencyRecords = new Map();
const applicationsById = new Map(fixtures.applications.items.map((application) => [
  application.id,
  { ...application, monitoring: application.monitoring ?? 'ACTIVE', environments: application.environments ?? [] },
]));
let nextDecisionNumber = 1;

function setCorsHeaders(request, response) {
  const origin = request.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
  }
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Idempotency-Key, X-Mock-Response, X-Mock-Role',
  );
  response.setHeader('Cache-Control', 'no-store');
}

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function sendError(response, status, code, message, traceId = 'trace-mock-request') {
  sendJson(response, status, { code, message, traceId, fieldErrors: [] });
}

function clone(value) {
  return structuredClone(value);
}

function fixtureError(name, response, status) {
  sendJson(response, status, clone(fixtures[name]));
}

function applyReadMockError(request, response) {
  const mockResponse = request.headers['x-mock-response'];
  if (mockResponse === 'forbidden') {
    fixtureError('forbidden', response, 403);
    return true;
  }
  if (mockResponse === 'service') {
    fixtureError('service', response, 503);
    return true;
  }
  return false;
}

function applyApplicationWriteRole(request, response) {
  const mockRole = request.headers['x-mock-role'];
  if (mockRole !== 'platform-admin' && mockRole !== 'operator') {
    fixtureError('forbidden', response, 403);
    return false;
  }
  return true;
}

function validateApplicationInput(body, response, includeEnvironments = false) {
  const allowedFields = new Set(['name', 'description', 'ownerTeam', 'runbookUrl']);
  if (includeEnvironments) allowedFields.add('environments');
  const fieldErrors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(response, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    return null;
  }

  for (const field of Object.keys(body)) {
    if (!allowedFields.has(field)) {
      fieldErrors.push({ field, code: 'READ_ONLY_OR_UNKNOWN_FIELD', message: `${field} cannot be supplied.` });
    }
  }

  const { name, description, ownerTeam, runbookUrl } = body;
  if (typeof name !== 'string' || name.trim().length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name.trim())) {
    fieldErrors.push({ field: 'name', code: 'INVALID_NAME', message: 'Use a name of 100 characters or fewer with lowercase letters, numbers, and single hyphens.' });
  }
  if (typeof description !== 'string' || description.trim().length === 0 || description.length > 500) {
    fieldErrors.push({ field: 'description', code: 'INVALID_DESCRIPTION', message: 'Description is required and must be 500 characters or fewer.' });
  }
  if (typeof ownerTeam !== 'string' || ownerTeam.trim().length === 0 || ownerTeam.length > 120) {
    fieldErrors.push({ field: 'ownerTeam', code: 'INVALID_OWNER_TEAM', message: 'Owner team is required and must be 120 characters or fewer.' });
  }
  try {
    const url = new URL(runbookUrl);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid scheme');
  } catch {
    fieldErrors.push({ field: 'runbookUrl', code: 'INVALID_RUNBOOK_URL', message: 'Enter a valid HTTP or HTTPS runbook URL.' });
  }

  if (includeEnvironments && body.environments !== undefined && (!Array.isArray(body.environments) || body.environments.length > 30)) {
    fieldErrors.push({ field: 'environments', code: 'INVALID_ENVIRONMENTS', message: 'Provide up to 30 environment configurations.' });
  }

  if (fieldErrors.length > 0) {
    sendJson(response, 422, {
      code: 'VALIDATION_FAILED',
      message: 'Review the application fields and try again.',
      traceId: 'trace-mock-application-validation',
      fieldErrors,
    });
    return null;
  }

  const normalized = {
    name: name.trim(),
    description: description.trim(),
    ownerTeam: ownerTeam.trim(),
    runbookUrl: runbookUrl.trim(),
  };
  if (!includeEnvironments) return normalized;

  const normalizedEnvironments = [];
  const environmentNames = new Set();
  for (const [index, environmentInput] of (body.environments ?? []).entries()) {
    const environment = validateEnvironmentInput(environmentInput, response);
    if (!environment) return null;
    const normalizedName = environment.name.toLowerCase();
    if (environmentNames.has(normalizedName)) {
      sendError(response, 409, 'ENVIRONMENT_NAME_EXISTS', `Environment names must be unique within an application (duplicate at index ${index}).`);
      return null;
    }
    environmentNames.add(normalizedName);
    normalizedEnvironments.push(environment);
  }
  return { ...normalized, environments: normalizedEnvironments };
}

function validateEnvironmentInput(body, response) {
  const fieldErrors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(response, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    return null;
  }
  const allowedFields = new Set(['name', 'baseUrl', 'healthPath', 'metricsPath', 'springBootAdminName', 'anomaly', 'sources', 'knowledge', 'notifications', 'enabled']);
  for (const field of Object.keys(body)) {
    if (!allowedFields.has(field)) fieldErrors.push({ field, code: 'READ_ONLY_OR_UNKNOWN_FIELD', message: `${field} cannot be supplied.` });
  }
  const requiredText = ['name', 'baseUrl', 'healthPath', 'metricsPath', 'springBootAdminName'];
  for (const field of requiredText) {
    if (typeof body[field] !== 'string' || (field !== 'springBootAdminName' && body[field].trim().length === 0)) {
      fieldErrors.push({ field, code: 'REQUIRED', message: `${field} must be a string${field === 'springBootAdminName' ? '.' : ' and cannot be empty.'}` });
    }
  }
  try {
    const url = new URL(body.baseUrl);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid URL scheme');
  } catch {
    fieldErrors.push({ field: 'baseUrl', code: 'INVALID_URL', message: 'Enter a valid HTTP or HTTPS base URL.' });
  }
  for (const field of ['healthPath', 'metricsPath']) {
    if (typeof body[field] === 'string' && !body[field].startsWith('/')) {
      fieldErrors.push({ field, code: 'INVALID_PATH', message: 'Endpoint paths must start with a slash.' });
    }
  }
  const anomaly = body.anomaly;
  if (!anomaly || typeof anomaly !== 'object' || typeof anomaly.metricName !== 'string' || !anomaly.metricName.trim() || typeof anomaly.tag !== 'string' || !Number.isFinite(anomaly.errorThreshold) || anomaly.errorThreshold < 1 || !Number.isInteger(anomaly.windowSeconds) || anomaly.windowSeconds < 1) {
    fieldErrors.push({ field: 'anomaly', code: 'INVALID_ANOMALY', message: 'Metric name, tag, positive error threshold, and positive window seconds are required.' });
  }
  const sources = body.sources;
  const allowedSourceTypes = new Set(['splunk', 'github', 'azureDevOps', 'loki', 'prometheus']);
  if (!sources || typeof sources !== 'object' || Array.isArray(sources)) {
    fieldErrors.push({ field: 'sources', code: 'INVALID_SOURCES', message: 'Sources must be an object containing supported source configurations.' });
  } else {
    for (const source of Object.keys(sources)) {
      if (!allowedSourceTypes.has(source)) {
        fieldErrors.push({ field: `sources.${source}`, code: 'UNSUPPORTED_SOURCE', message: `${source} is not a supported data source.` });
        continue;
      }
      const config = sources[source];
      if (!config || typeof config !== 'object' || Array.isArray(config)) {
        fieldErrors.push({ field: `sources.${source}`, code: 'INVALID_SOURCE', message: `${source} settings must be an object.` });
        continue;
      }
      const requiredFields = source === 'splunk' ? ['index', 'searchFilter', 'secretRef']
        : source === 'github' ? ['repo', 'secretRef']
          : source === 'azureDevOps' ? ['organization', 'project', 'secretRef', 'pipelineIds']
            : ['url', 'query', 'secretRef'];
      for (const field of requiredFields) {
        if (field === 'pipelineIds') continue;
        if (typeof config[field] !== 'string' || !config[field].trim()) {
          fieldErrors.push({ field: `sources.${source}.${field}`, code: 'REQUIRED', message: `${field} is required when ${source} is configured.` });
        }
      }
      if (['loki', 'prometheus'].includes(source)) {
        try {
          const url = new URL(config.url);
          if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid URL scheme');
        } catch {
          fieldErrors.push({ field: `sources.${source}.url`, code: 'INVALID_URL', message: `${source} URL must use HTTP or HTTPS.` });
        }
      }
    }
  }
  if (sources?.azureDevOps && (!Array.isArray(sources.azureDevOps.pipelineIds) || sources.azureDevOps.pipelineIds.some((id) => !Number.isInteger(id) || id < 0))) {
    fieldErrors.push({ field: 'sources.azureDevOps.pipelineIds', code: 'INVALID_PIPELINES', message: 'Pipeline IDs must be non-negative integers.' });
  }
  if (!body.knowledge || !Array.isArray(body.knowledge.runbookUrls) || body.knowledge.runbookUrls.some((url) => typeof url !== 'string')) {
    fieldErrors.push({ field: 'knowledge.runbookUrls', code: 'INVALID_RUNBOOKS', message: 'Runbook URLs must be provided as a list of strings.' });
  }
  const validChannelTypes = new Set(['EMAIL', 'TEAMS']);
  if (!body.notifications || !Array.isArray(body.notifications.channels) || body.notifications.channels.some((channel) => !channel || typeof channel !== 'object' || !validChannelTypes.has(channel.type) || typeof channel.target !== 'string' || !channel.target.trim())) {
    fieldErrors.push({ field: 'notifications.channels', code: 'INVALID_CHANNELS', message: 'Notification channels require EMAIL or TEAMS and a target.' });
  }
  if (typeof body.enabled !== 'boolean') {
    fieldErrors.push({ field: 'enabled', code: 'INVALID_ENABLED', message: 'Enabled must be a boolean.' });
  }
  if (fieldErrors.length) {
    sendJson(response, 422, { code: 'VALIDATION_FAILED', message: 'Review the environment fields and try again.', traceId: 'trace-mock-environment-validation', fieldErrors });
    return null;
  }

  return {
    name: body.name.trim(), baseUrl: body.baseUrl.trim(), healthPath: body.healthPath.trim(),
    metricsPath: body.metricsPath.trim(), springBootAdminName: body.springBootAdminName.trim(),
    anomaly: { metricName: anomaly.metricName.trim(), tag: anomaly.tag.trim(), errorThreshold: anomaly.errorThreshold, windowSeconds: anomaly.windowSeconds },
    sources: Object.fromEntries(Object.entries(sources).filter(([source]) => allowedSourceTypes.has(source)).map(([source, config]) => {
      if (source === 'splunk') return [source, { index: config.index.trim(), searchFilter: config.searchFilter.trim(), secretRef: config.secretRef.trim() }];
      if (source === 'github') return [source, { repo: config.repo.trim(), secretRef: config.secretRef.trim() }];
      if (source === 'azureDevOps') return [source, { organization: config.organization.trim(), project: config.project.trim(), pipelineIds: config.pipelineIds, secretRef: config.secretRef.trim() }];
      return [source, { url: config.url.trim(), query: config.query.trim(), secretRef: config.secretRef.trim() }];
    })),
    knowledge: { runbookUrls: body.knowledge.runbookUrls.map((url) => url.trim()) },
    notifications: { channels: body.notifications.channels.map((channel) => ({ type: channel.type, target: channel.target.trim() })) },
    enabled: body.enabled,
  };
}

function hasDuplicateEnvironmentName(application, name, exceptId = null) {
  return application.environments.some((environment) => environment.environmentId !== exceptId && environment.name.toLowerCase() === name.toLowerCase());
}

function environmentKey(name) {
  const key = name.trim().toLowerCase().replace(/\s+/g, '-');
  return key === 'prod' ? 'production' : key;
}

function syncApplicationEnvironmentKeys(application, previousName, nextName) {
  const previousKey = previousName ? environmentKey(previousName) : null;
  const nextKey = environmentKey(nextName);
  if (previousKey && previousKey !== nextKey && !application.environments.some((environment) => environmentKey(environment.name) === previousKey)) {
    application.environmentIds = application.environmentIds.filter((id) => id !== previousKey);
  }
  if (!application.environmentIds.includes(nextKey)) application.environmentIds.push(nextKey);
}

function listEnvironments() {
  const items = clone(fixtures.environments.items);
  const knownIds = new Set(items.map((environment) => environment.environmentId));
  for (const application of applicationsById.values()) {
    for (const environment of application.environments) {
      const environmentId = environmentKey(environment.name);
      if (!knownIds.has(environmentId)) {
        knownIds.add(environmentId);
        items.push({ environmentId, name: environment.name, description: 'Application environment configuration.', applicationCount: 0, status: 'ACTIVE' });
      }
    }
  }
  for (const environment of items) {
    environment.applicationCount = [...applicationsById.values()].filter((application) => application.environmentIds.includes(environment.environmentId)).length;
  }
  return { items };
}

async function createApplicationEnvironment(request, response, applicationId) {
  if (!applyApplicationWriteRole(request, response)) return;
  const application = applicationsById.get(applicationId);
  if (!application) return sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
  const input = validateEnvironmentInput(await readJsonBody(request), response);
  if (!input) return;
  if (hasDuplicateEnvironmentName(application, input.name)) return sendError(response, 409, 'ENVIRONMENT_NAME_EXISTS', 'An environment with this name already exists for the application.');
  const environment = { environmentId: randomUUID(), ...input };
  application.environments.push(environment);
  syncApplicationEnvironmentKeys(application, null, environment.name);
  sendJson(response, 201, environment);
}

async function updateApplicationEnvironment(request, response, applicationId, environmentId) {
  if (!applyApplicationWriteRole(request, response)) return;
  const application = applicationsById.get(applicationId);
  if (!application) return sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
  const index = application.environments.findIndex((environment) => environment.environmentId === environmentId);
  if (index < 0) return sendError(response, 404, 'NOT_FOUND', 'Environment was not found for this application.');
  const input = validateEnvironmentInput(await readJsonBody(request), response);
  if (!input) return;
  if (hasDuplicateEnvironmentName(application, input.name, environmentId)) return sendError(response, 409, 'ENVIRONMENT_NAME_EXISTS', 'An environment with this name already exists for the application.');
  const environment = { environmentId, ...input };
  const previousName = application.environments[index].name;
  application.environments[index] = environment;
  syncApplicationEnvironmentKeys(application, previousName, environment.name);
  sendJson(response, 200, environment);
}

function deleteApplicationEnvironment(request, response, applicationId, environmentId) {
  if (!applyApplicationWriteRole(request, response)) return;
  const application = applicationsById.get(applicationId);
  if (!application) return sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
  const index = application.environments.findIndex((environment) => environment.environmentId === environmentId);
  if (index < 0) return sendError(response, 404, 'NOT_FOUND', 'Environment was not found for this application.');
  const [removed] = application.environments.splice(index, 1);
  const key = environmentKey(removed.name);
  if (!application.environments.some((environment) => environmentKey(environment.name) === key)) {
    application.environmentIds = application.environmentIds.filter((id) => id !== key);
  }
  response.writeHead(204);
  response.end();
}

function hasDuplicateApplicationName(name, exceptId = null) {
  const normalizedName = name.toLowerCase();
  return [...applicationsById.values()].some(
    (application) => application.id !== exceptId && application.name.toLowerCase() === normalizedName,
  );
}

function registrationInput(body, response) {
  if (!body || typeof body !== 'object' || !body.application || typeof body.application !== 'object') {
    sendError(response, 400, 'INVALID_BODY', 'Request must contain application and environments.');
    return null;
  }
  const { criticality = 'MEDIUM', ...application } = body.application;
  if (!['LOW', 'MEDIUM', 'HIGH'].includes(criticality)) {
    sendError(response, 422, 'INVALID_CRITICALITY', 'Criticality must be LOW, MEDIUM, or HIGH.');
    return null;
  }
  const validated = validateApplicationInput({ ...application, environments: body.environments }, response, true);
  if (validated && validated.environments.length === 0) {
    sendError(response, 422, 'ENVIRONMENT_REQUIRED', 'At least one environment is required for a registration.');
    return null;
  }
  return validated ? { ...validated, criticality } : null;
}

function registrationView(application) {
  const { id, name, description, ownerTeam, runbookUrl, criticality, registryCriticality, environments, monitoring, createdAt, updatedAt } = application;
  return {
    applicationId: id,
    application: {
      name, description, ownerTeam, runbookUrl,
      criticality: registryCriticality ?? (criticality === 'CRITICAL' || criticality === 'HIGH' ? 'HIGH' : 'MEDIUM'),
    },
    environments: environments.map(({ environmentId, ...environment }) => ({ id: environmentId, ...clone(environment) })),
    monitoring: monitoring ?? 'ACTIVE', createdAt, updatedAt: updatedAt ?? createdAt,
  };
}

function registrationChecks(environments) {
  return environments.flatMap((environment) => {
    const sources = environment.sources ?? {};
    const checks = [
      { environment: environment.name, source: 'health', result: 'OK', message: 'UP in 120 ms' },
      { environment: environment.name, source: 'metrics', result: 'OK', message: 'Metrics endpoint responded' },
    ];
    for (const [source, label] of [['splunk', 'search returned'], ['github', 'repository not found'], ['azureDevOps', 'pipeline endpoint responded']]) {
      checks.push(sources[source]
        ? { environment: environment.name, source: source === 'azureDevOps' ? 'azure-devops' : source, result: source === 'github' ? 'FAILED' : 'OK', message: label }
        : { environment: environment.name, source: source === 'azureDevOps' ? 'azure-devops' : source, result: 'SKIPPED', message: 'not configured' });
    }
    return checks;
  });
}

async function validateRegistration(request, response) {
  if (!applyApplicationWriteRole(request, response)) return;
  const input = registrationInput(await readJsonBody(request), response);
  if (!input) return;
  const checks = registrationChecks(input.environments);
  sendJson(response, 200, { valid: checks.every((check) => check.result !== 'FAILED'), checks });
}

async function createRegistration(request, response) {
  if (!applyApplicationWriteRole(request, response)) return;
  const input = registrationInput(await readJsonBody(request), response);
  if (!input) return;
  if (hasDuplicateApplicationName(input.name)) return sendError(response, 409, 'APPLICATION_NAME_EXISTS', 'An application with this name is already registered.');
  const now = new Date().toISOString();
  const application = {
    id: randomUUID(), name: input.name, description: input.description, ownerTeam: input.ownerTeam, runbookUrl: input.runbookUrl,
    criticality: input.criticality === 'HIGH' ? 'HIGH' : 'STANDARD', registryCriticality: input.criticality, healthStatus: 'UNAVAILABLE', monitoring: 'ACTIVE',
    createdAt: now, updatedAt: now,
    environments: input.environments.map((environment) => ({ environmentId: randomUUID(), ...environment })),
    environmentIds: [...new Set(input.environments.map((environment) => environmentKey(environment.name)))],
    openIncidentCount: 0, lastTelemetryAt: null, latestDeployment: null,
  };
  applicationsById.set(application.id, application);
  const sources = Object.fromEntries(['splunk', 'github', 'azureDevOps', 'loki', 'prometheus'].map((source) => [source, input.environments.some((environment) => environment.sources[source])]));
  const checks = {
    health: input.environments.length ? 'OK' : 'NOT_CONFIGURED', metrics: input.environments.length ? 'OK' : 'NOT_CONFIGURED',
    splunk: sources.splunk ? 'OK' : 'NOT_CONFIGURED', github: sources.github ? 'FAILED: repository not found' : 'NOT_CONFIGURED',
    azureDevOps: sources.azureDevOps ? 'OK' : 'NOT_CONFIGURED',
  };
  if (sources.loki) checks.loki = 'OK';
  if (sources.prometheus) checks.prometheus = 'OK';
  sendJson(response, 201, { applicationId: application.id, environments: application.environments.map(({ environmentId, name }) => ({ id: environmentId, name })), checks });
}

async function updateRegistration(request, response, applicationId) {
  if (!applyApplicationWriteRole(request, response)) return;
  const current = applicationsById.get(applicationId);
  if (!current) return sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
  const input = registrationInput(await readJsonBody(request), response);
  if (!input) return;
  if (hasDuplicateApplicationName(input.name, applicationId)) return sendError(response, 409, 'APPLICATION_NAME_EXISTS', 'An application with this name is already registered.');
  const oldByName = new Map(current.environments.map((environment) => [environment.name.toLowerCase(), environment.environmentId]));
  const updated = {
    ...current, name: input.name, description: input.description, ownerTeam: input.ownerTeam, runbookUrl: input.runbookUrl,
    criticality: input.criticality === 'HIGH' ? 'HIGH' : 'STANDARD', registryCriticality: input.criticality, updatedAt: new Date().toISOString(),
    environments: input.environments.map((environment) => ({ environmentId: oldByName.get(environment.name.toLowerCase()) ?? randomUUID(), ...environment })),
  };
  updated.environmentIds = [...new Set(updated.environments.map((environment) => environmentKey(environment.name)))];
  applicationsById.set(applicationId, updated);
  sendJson(response, 200, registrationView(updated));
}

function setApplicationStatus(request, response, applicationId) {
  if (!applyApplicationWriteRole(request, response)) return;
  const application = applicationsById.get(applicationId);
  if (!application) return sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
  return readJsonBody(request).then((body) => {
    if (typeof body.enabled !== 'boolean') return sendError(response, 422, 'INVALID_STATUS', 'enabled must be a boolean.');
    application.monitoring = body.enabled ? 'ACTIVE' : 'PAUSED';
    application.updatedAt = new Date().toISOString();
    sendJson(response, 200, { applicationId, monitoring: application.monitoring, changedAt: application.updatedAt });
  });
}

function testApplicationSource(request, response, applicationId, environmentId, source) {
  if (!applyApplicationWriteRole(request, response)) return;
  const application = applicationsById.get(applicationId);
  const environment = application?.environments.find((item) => item.environmentId === environmentId);
  if (!environment) return sendError(response, 404, 'NOT_FOUND', 'Environment was not found for this application.');
  const sourceKey = source === 'azure-devops' ? 'azureDevOps' : source;
  if (!['health', 'splunk', 'github', 'azure-devops'].includes(source)) return sendError(response, 400, 'UNSUPPORTED_SOURCE', 'Source must be health, splunk, github, or azure-devops.');
  const configured = source === 'health' || !!environment.sources[sourceKey];
  const failed = source === 'github' && configured;
  sendJson(response, 200, {
    source, result: !configured ? 'SKIPPED' : failed ? 'FAILED' : 'OK',
    message: !configured ? 'not configured' : failed ? 'repository not found' : source === 'health' ? 'UP in 120 ms' : 'connection verified',
    checkedAt: new Date().toISOString(),
  });
}

function deleteApplication(request, response, applicationId) {
  if (!applyApplicationWriteRole(request, response)) return;
  if (!applicationsById.has(applicationId)) {
    sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
    return;
  }

  applicationsById.delete(applicationId);
  response.writeHead(204);
  response.end();
}

function applyDecisionMockError(request, response) {
  const mockResponse = request.headers['x-mock-response'];
  const mockRole = request.headers['x-mock-role'];
  if (mockResponse === 'forbidden' || (mockRole && mockRole !== 'engineer')) {
    fixtureError('forbidden', response, 403);
    return true;
  }
  if (mockResponse === 'validation') {
    fixtureError('validation', response, 422);
    return true;
  }
  if (mockResponse === 'conflict') {
    fixtureError('conflict', response, 409);
    return true;
  }
  if (mockResponse === 'service') {
    fixtureError('service', response, 503);
    return true;
  }
  return false;
}

async function readJsonBody(request) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > maxRequestBytes) {
      const error = new Error('Request body is too large.');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Request body must contain valid JSON.');
    error.statusCode = 400;
    throw error;
  }
}

function parseCursor(cursor) {
  if (!cursor) {
    return 0;
  }

  try {
    const decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (Number.isInteger(decoded.offset) && decoded.offset >= 0) {
      return decoded.offset;
    }
  } catch {
    // Return a consistent API error below for malformed cursors.
  }
  return null;
}

function encodeCursor(offset) {
  return Buffer.from(JSON.stringify({ offset })).toString('base64url');
}

function listIncidents(url) {
  const fixture = clone(fixtures.incidents);
  const params = url.searchParams;
  const statuses = params.getAll('status');
  const severities = params.getAll('severity');
  const applicationId = params.get('applicationId');
  const environment = params.get('environment');
  const from = params.get('from');
  const to = params.get('to');
  const requestedLimit = Number(params.get('limit') ?? 25);
  const limit = Number.isFinite(requestedLimit)
    ? Math.max(1, Math.min(100, Math.floor(requestedLimit)))
    : 25;
  const offset = parseCursor(params.get('cursor'));

  if (offset === null) {
    return { error: 'Invalid cursor.' };
  }

  const filtered = fixture.items.filter((incident) => {
    const createdAt = Date.parse(incident.createdAt);
    return (
      (statuses.length === 0 || statuses.includes(incident.status)) &&
      (severities.length === 0 || severities.includes(incident.severity)) &&
      (!applicationId || applicationId === incident.applicationId || applicationId === incident.application) &&
      (!environment || environment === incident.environment) &&
      (!from || createdAt >= Date.parse(from)) &&
      (!to || createdAt < Date.parse(to))
    );
  });

  const items = filtered.slice(offset, offset + limit);
  const hasMore = offset + items.length < filtered.length;
  return {
    items,
    page: {
      limit,
      hasMore,
      nextCursor: hasMore ? encodeCursor(offset + items.length) : null,
    },
  };
}

function listApplications(url) {
  const fixture = {
    generatedAt: new Date().toISOString(),
    items: clone([...applicationsById.values()].map(({ registryCriticality: _registryCriticality, updatedAt: _updatedAt, ...application }) => application)),
  };
  const status = url.searchParams.get('status');
  const environmentId = url.searchParams.get('environment');
  const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();

  fixture.items = fixture.items.filter((application) =>
    (!status || application.healthStatus === status) &&
    (!environmentId || application.environmentIds.includes(environmentId)) &&
    (!search || `${application.name} ${application.id} ${application.ownerTeam}`.toLowerCase().includes(search)),
  );
  return fixture;
}

function getDashboardSummary() {
  const applications = [...applicationsById.values()];
  const recentDeployments = applications
    .filter((application) => application.latestDeployment)
    .map((application) => ({
      ...application.latestDeployment,
      applicationId: application.id,
      applicationName: application.name,
    }))
    .sort((left, right) => Date.parse(right.deployedAt) - Date.parse(left.deployedAt))
    .slice(0, 5);

  return {
    ...clone(fixtures.dashboard),
    generatedAt: new Date().toISOString(),
    applicationCounts: {
      healthy: applications.filter((application) => application.healthStatus === 'HEALTHY').length,
      degraded: applications.filter((application) => application.healthStatus === 'DEGRADED').length,
      unavailable: applications.filter((application) => application.healthStatus === 'UNAVAILABLE').length,
    },
    recentDeployments,
  };
}

function getApplicationDetail(applicationId) {
  const application = applicationsById.get(applicationId);
  if (!application) {
    return null;
  }

  const environmentSummaries = listEnvironments().items
    .filter((environment) => application.environmentIds.includes(environment.environmentId))
    .map(({ environmentId, name, description, status }) => ({ environmentId, name, description, status }));
  const relatedIncidents = fixtures.incidents.items
    .filter((incident) => incident.applicationId === applicationId || incident.application === application.name)
    .map(({ incidentId, title, severity, status, environment, updatedAt }) => ({
      incidentId,
      title,
      severity,
      status,
      environment,
      updatedAt,
    }));

  const { registryCriticality: _registryCriticality, ...summary } = clone(application);
  return { ...summary, environmentSummaries, relatedIncidents };
}

function getIncidentDetail(incidentId, mockRole = 'engineer') {
  const detail = clone(fixtures.incidentDetail);
  if (detail.incidentId !== incidentId) {
    return null;
  }
  if (mockRole !== 'engineer' || (decisionsByIncident.get(incidentId) ?? []).length > 0) {
    detail.allowedActions = [];
  }
  detail.events.push(...clone(decisionsByIncident.get(incidentId) ?? []));
  return detail;
}

async function submitDecision(request, response, incidentId) {
  if (applyDecisionMockError(request, response)) {
    return;
  }

  const detail = getIncidentDetail(incidentId, request.headers['x-mock-role'] ?? 'engineer');
  if (!detail) {
    sendError(response, 404, 'NOT_FOUND', 'Incident was not found.');
    return;
  }

  const idempotencyKey = request.headers['idempotency-key'];
  if (typeof idempotencyKey !== 'string' || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    sendError(response, 400, 'INVALID_IDEMPOTENCY_KEY', 'A valid Idempotency-Key header is required.');
    return;
  }

  const body = await readJsonBody(request);
  if (!['APPROVE', 'REJECT'].includes(body.decision)) {
    sendError(response, 422, 'VALIDATION_FAILED', 'Decision must be APPROVE or REJECT.');
    return;
  }

  const signature = `${body.decision}:${body.reason ?? ''}`;
  const recordKey = `${incidentId}:${idempotencyKey}`;
  const previous = idempotencyRecords.get(recordKey);
  if (previous) {
    if (previous.signature !== signature) {
      fixtureError('conflict', response, 409);
      return;
    }
    sendJson(response, 202, clone(previous.receipt));
    return;
  }

  if ((decisionsByIncident.get(incidentId) ?? []).length > 0) {
    fixtureError('conflict', response, 409);
    return;
  }

  const now = new Date().toISOString();
  const decisionId = `dec-mock-${String(nextDecisionNumber++).padStart(4, '0')}`;
  const receipt = {
    decisionId,
    incidentId,
    decision: body.decision,
    processingStatus: 'RECEIVED',
    submittedAt: now,
    statusUrl: `/api/v1/incidents/${encodeURIComponent(incidentId)}`,
  };
  const event = {
    eventId: decisionId,
    type: 'DECISION_SUBMITTED',
    occurredAt: now,
    summary: `${body.decision === 'APPROVE' ? 'Approval' : 'Rejection'} submitted; awaiting backend processing.`,
    actor: 'mock-engineer',
  };

  const incidentEvents = decisionsByIncident.get(incidentId) ?? [];
  incidentEvents.push(event);
  decisionsByIncident.set(incidentId, incidentEvents);
  idempotencyRecords.set(recordKey, { signature, receipt });
  sendJson(response, 202, receipt);
}

async function handleRequest(request, response) {
  setCorsHeaders(request, response);

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const pathname = url.pathname;

  if (request.method === 'GET' && pathname === '/api/v1/dashboard/summary') {
    if (applyReadMockError(request, response)) return;
    sendJson(response, 200, getDashboardSummary());
    return;
  }

  if (request.method === 'POST' && pathname === '/api/v1/registrations/validate') {
    await validateRegistration(request, response);
    return;
  }
  if (request.method === 'POST' && pathname === '/api/v1/registrations') {
    await createRegistration(request, response);
    return;
  }
  const registrationMatch = pathname.match(/^\/api\/v1\/registrations\/([^/]+)$/);
  if (registrationMatch) {
    const applicationId = decodeURIComponent(registrationMatch[1]);
    if (request.method === 'GET') {
      if (applyReadMockError(request, response)) return;
      const application = applicationsById.get(applicationId);
      return application ? sendJson(response, 200, registrationView(application)) : sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
    }
    if (request.method === 'PUT') {
      await updateRegistration(request, response, applicationId);
      return;
    }
  }

  if (request.method === 'GET' && pathname === '/api/v1/applications') {
    if (applyReadMockError(request, response)) return;
    sendJson(response, 200, listApplications(url));
    return;
  }

  if (request.method === 'GET' && pathname === '/api/v1/environments') {
    if (applyReadMockError(request, response)) return;
    sendJson(response, 200, listEnvironments());
    return;
  }

  const applicationEnvironmentMatch = pathname.match(/^\/api\/v1\/applications\/([^/]+)\/environments(?:\/([^/]+))?$/);
  if (applicationEnvironmentMatch) {
    const applicationId = decodeURIComponent(applicationEnvironmentMatch[1]);
    const environmentId = applicationEnvironmentMatch[2] ? decodeURIComponent(applicationEnvironmentMatch[2]) : null;
    const application = applicationsById.get(applicationId);
    if (request.method === 'GET' && !environmentId) {
      if (applyReadMockError(request, response)) return;
      if (!application) return sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
      sendJson(response, 200, { items: clone(application.environments) });
      return;
    }
    if (request.method === 'POST' && !environmentId) {
      await createApplicationEnvironment(request, response, applicationId);
      return;
    }
    if (request.method === 'PUT' && environmentId) {
      await updateApplicationEnvironment(request, response, applicationId, environmentId);
      return;
    }
    if (request.method === 'DELETE' && environmentId) {
      deleteApplicationEnvironment(request, response, applicationId, environmentId);
      return;
    }
  }

  const sourceTestMatch = pathname.match(/^\/api\/v1\/applications\/([^/]+)\/environments\/([^/]+)\/test\/([^/]+)$/);
  if (request.method === 'POST' && sourceTestMatch) {
    testApplicationSource(request, response, ...sourceTestMatch.slice(1).map(decodeURIComponent));
    return;
  }

  const applicationStatusMatch = pathname.match(/^\/api\/v1\/applications\/([^/]+)\/status$/);
  if (request.method === 'PATCH' && applicationStatusMatch) {
    await setApplicationStatus(request, response, decodeURIComponent(applicationStatusMatch[1]));
    return;
  }

  const applicationMatch = pathname.match(/^\/api\/v1\/applications\/([^/]+)$/);
  if (request.method === 'DELETE' && applicationMatch) {
    deleteApplication(request, response, decodeURIComponent(applicationMatch[1]));
    return;
  }
  if (request.method === 'GET' && applicationMatch) {
    if (applyReadMockError(request, response)) return;
    const application = getApplicationDetail(decodeURIComponent(applicationMatch[1]));
    if (!application) {
      sendError(response, 404, 'NOT_FOUND', 'Application was not found.');
      return;
    }
    sendJson(response, 200, application);
    return;
  }

  if (request.method === 'GET' && pathname === '/api/v1/incidents') {
    if (applyReadMockError(request, response)) return;
    const result = listIncidents(url);
    if (result.error) {
      sendError(response, 400, 'INVALID_CURSOR', result.error);
      return;
    }
    sendJson(response, 200, result);
    return;
  }

  const decisionMatch = pathname.match(/^\/api\/v1\/incidents\/([^/]+)\/decisions$/);
  if (request.method === 'POST' && decisionMatch) {
    await submitDecision(request, response, decodeURIComponent(decisionMatch[1]));
    return;
  }

  const detailMatch = pathname.match(/^\/api\/v1\/incidents\/([^/]+)$/);
  if (request.method === 'GET' && detailMatch) {
    if (applyReadMockError(request, response)) return;
    const detail = getIncidentDetail(
      decodeURIComponent(detailMatch[1]),
      request.headers['x-mock-role'] ?? 'engineer',
    );
    if (!detail) {
      sendError(response, 404, 'NOT_FOUND', 'Incident was not found.');
      return;
    }
    sendJson(response, 200, detail);
    return;
  }

  sendError(response, 404, 'NOT_FOUND', 'Mock API route was not found.');
}

const configuredPort = Number(process.env.MOCK_API_PORT ?? 4301);
if (!Number.isInteger(configuredPort) || configuredPort < 1 || configuredPort > 65535) {
  throw new Error('MOCK_API_PORT must be an integer between 1 and 65535.');
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    sendError(response, status, status === 500 ? 'MOCK_SERVER_ERROR' : 'INVALID_REQUEST', error.message);
  });
});

server.listen(configuredPort, '127.0.0.1', () => {
  process.stdout.write(`OpsPilot mock API listening at http://127.0.0.1:${configuredPort}\n`);
});

function stopServer() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', stopServer);
process.on('SIGTERM', stopServer);
