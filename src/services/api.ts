import { auth } from '../lib/firebase.ts';
import type {
  AmendmentRecord,
  AnalysisRecord,
  AuditLogRecord,
  ProjectRecord,
  StatuteDocumentRecord,
  UploadedArtifact,
  UserProfile,
  UserRole,
  WorkspaceRecord,
} from '../types/legal.ts';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return {};
  }
  const token = await currentUser.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export interface DemoPayload {
  workspaces: WorkspaceRecord[];
  projects: ProjectRecord[];
  analyses: AnalysisRecord[];
  amendments: AmendmentRecord[];
  statutes: StatuteDocumentRecord[];
}

export interface BootstrapPayload extends DemoPayload {
  user: UserProfile;
  auditLogs: AuditLogRecord[];
}

export async function fetchDemoWorkspace(): Promise<DemoPayload> {
  const res = await fetch('/api/demo');
  return handleResponse<DemoPayload>(res);
}

export async function fetchAuthenticatedBootstrap(): Promise<BootstrapPayload> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/bootstrap', { headers });
  return handleResponse<BootstrapPayload>(res);
}

export async function updateUserRoleApi(role: UserRole): Promise<{ user: UserProfile }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/profile/role', {
    method: 'PATCH',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role }),
  });
  return handleResponse(res);
}

export async function createWorkspaceApi(input: {
  name: string;
  organization: string;
  defaultJurisdictions: string[];
}): Promise<{ workspace: WorkspaceRecord }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/workspaces', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleResponse(res);
}

export async function parseProductDocumentApi(file: File): Promise<{ artifact: UploadedArtifact }> {
  const headers = await getAuthHeaders();
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/documents/parse', {
    method: 'POST',
    headers,
    body: form,
  });
  return handleResponse(res);
}

export async function uploadStatuteApi(formData: FormData): Promise<{ statute: StatuteDocumentRecord }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/statutes/upload', {
    method: 'POST',
    headers,
    body: formData,
  });
  return handleResponse(res);
}

export async function startAnalysisApi(payload: {
  workspaceId: number;
  productName: string;
  industry: string;
  countries: string[];
  featureDescription: string;
  dataTypes: string[];
  storageLocations: string[];
  thirdPartyIntegrations: string[];
  crossBorderTransfers: string;
  auditRequirements: string;
  uploadedArtifacts: UploadedArtifact[];
  selectedFrameworks: string[];
}): Promise<{ jobId: string; project: ProjectRecord }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/analyses/start', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function pollAnalysisJobApi(jobId: string): Promise<{
  job: {
    jobId: string;
    status: 'running' | 'completed' | 'failed';
    currentStepIndex: number;
    currentStepLabel: string;
    analysisId?: number;
    projectId?: number;
    error?: string;
  };
}> {
  const headers = await getAuthHeaders();
  const res = await fetch(`/api/analyses/jobs/${encodeURIComponent(jobId)}`, { headers });
  return handleResponse(res);
}

export async function simulateAmendmentApi(payload: {
  analysisId: number;
  frameworkCode: string;
  targetProvision: string;
  originalText: string;
  simulatedText: string;
  effectiveDate: string;
  jurisdiction: string;
  affectedScope: string;
}): Promise<{ amendment: AmendmentRecord; newAnalysis: AnalysisRecord }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/amendments/simulate', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function explainLegalItemApi(payload: {
  title: string;
  legalText: string;
  context?: string;
}): Promise<{ plainExplanation: string; keyTakeaway: string; engineeringAction: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/explain', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}
