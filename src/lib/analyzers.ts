'use client';

import { getAdminTokenSync } from '@/lib/auth';

/** Analyzer/instrument types — ευθυγραμμισμένα με το astra API. */

export type AnalyzerProtocol = 'ASTM' | 'HL7';
export type AnalyzerMode = 'server' | 'client';
export type RuntimeState =
  | 'stopped'
  | 'listening'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface AnalyzerOptions {
  ackTimeoutMs: number;
  reconnectMs: number;
  frameSize: number;
  checksum: boolean;
  hl7Version: string;
  orderMessageType: string;
}

export interface AnalyzerRuntime {
  instrumentId: string;
  code: string;
  mode: AnalyzerMode;
  protocol: AnalyzerProtocol;
  host: string | null;
  port: number;
  state: RuntimeState;
  peer: string | null;
  lastError: string | null;
  since: string;
}

export interface AnalyzerTunnel {
  publicEndpoint: string;
  proto: string;
  localPort: number | null;
  localAddr: string | null;
  provider: string;
}

export interface Analyzer {
  id: string;
  code: string;
  name: string;
  model: string | null;
  protocol: AnalyzerProtocol;
  mode: AnalyzerMode;
  host: string | null;
  port: number;
  profile: string;
  enabled: boolean;
  /** Server mode: IP/CIDR allow-list. Κενό = ισχύει το global default. */
  allowedIps: string[];
  /** Χειροκίνητο δημόσιο endpoint για τους αναλυτές (π.χ. ngrok ή DDNS). */
  publicEndpoint: string | null;
  options: AnalyzerOptions;
  runtime?: AnalyzerRuntime | null;
  /** Tunnel που προωθεί στην τοπική port (ανιχνεύεται αυτόματα). */
  tunnel?: AnalyzerTunnel | null;
  /** Endpoint που πρέπει να δηλώσει ο αναλυτής (manual → tunnel → local). */
  effectiveEndpoint?: string;
  /** Μονάδα υγείας / ιατρείο στο οποίο ανήκει ο αναλυτής. */
  healthUnitId?: string | null;
}

export interface AnalyzerInput {
  code: string;
  name: string;
  model?: string | null;
  protocol: AnalyzerProtocol;
  mode: AnalyzerMode;
  host?: string | null;
  port: number;
  profile?: string;
  enabled?: boolean;
  allowedIps?: string[];
  publicEndpoint?: string | null;
  healthUnitId?: string | null;
  options?: Partial<AnalyzerOptions>;
}

export interface HealthUnit {
  id: string;
  userId: string | null;
  code: string;
  name: string;
  vatNumber?: string | null;
  hdykaUnitId?: string | null;
  active: boolean;
  examCount?: number;
  members?: UnitMember[];
  memberCount?: number;
}

export interface UnitMember {
  id: string;
  unitId: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  source: 'hdyka' | 'manual';
}

export interface DirectoryUser {
  id: string;
  name: string | null;
  email: string | null;
}

export interface UnitSyncResult {
  users: number;
  unitsCreated: number;
  unitsUpdated: number;
  memberships: number;
  skipped: number;
}

export interface ExamMapping {
  id: string;
  examCode: string;
  examName: string;
  loincCode: string;
  analyzerCode: string | null;
  analyzerName: string | null;
  unit: string | null;
  refLow: number | null;
  refHigh: number | null;
  specimen: string | null;
  active: boolean;
}

export interface UnitExam {
  id: string;
  unitId: string;
  active: boolean;
  exam: ExamMapping;
}

export interface WorklistItem {
  unitId: string;
  unitCode: string;
  unitName: string;
  orderCode: string;
  sampleId: string;
  examCode: string;
  examName: string;
  loincCode: string;
  analyzerCode: string | null;
  unitOfMeasure: string | null;
}

export interface AnalyzerSecurityPolicy {
  allowedIps: string[];
}

export interface AnalyzerProfile {
  name: string;
  label: string;
  protocols: AnalyzerProtocol[];
  defaults?: Partial<AnalyzerOptions>;
}

export interface AnalyzerMessage {
  id: string;
  instrumentId: string | null;
  direction: 'in' | 'out';
  protocol: AnalyzerProtocol;
  mode: AnalyzerMode | null;
  messageType: string | null;
  controlId: string | null;
  status: string | null;
  error: string | null;
  payload: string;
  createdAt: string;
}

export const RUNTIME_LABELS: Record<RuntimeState, string> = {
  connected: 'Συνδεδεμένος',
  listening: 'Σε αναμονή',
  connecting: 'Σύνδεση…',
  disconnected: 'Αποσυνδεδεμένος',
  error: 'Σφάλμα',
  stopped: 'Ανενεργός',
};

export const PROTOCOL_LABELS: Record<AnalyzerProtocol, string> = {
  ASTM: 'ASTM E1394',
  HL7: 'HL7 v2 / MLLP',
};

export const MODE_LABELS: Record<AnalyzerMode, string> = {
  server: 'Server (αναμονή)',
  client: 'Client (σύνδεση)',
};

async function astraFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAdminTokenSync();
  let res: Response;

  try {
    res = await fetch(`/api/astra${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error('Δεν είναι δυνατή η επικοινωνία με το admin API.');
  }

  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 300) };
    }
  }

  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  }

  return data as T;
}

export function listAnalyzers(): Promise<Analyzer[]> {
  return astraFetch<Analyzer[]>('/instruments');
}

export function getAnalyzer(id: string): Promise<Analyzer> {
  return astraFetch<Analyzer>(`/instruments/${id}`);
}

export function createAnalyzer(input: AnalyzerInput): Promise<Analyzer> {
  return astraFetch<Analyzer>('/instruments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAnalyzer(id: string, input: Partial<AnalyzerInput>): Promise<Analyzer> {
  return astraFetch<Analyzer>(`/instruments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function deleteAnalyzer(id: string): Promise<void> {
  await astraFetch<unknown>(`/instruments/${id}`, { method: 'DELETE' });
}

export function restartAnalyzer(id: string): Promise<{ ok: boolean; runtime: AnalyzerRuntime | null }> {
  return astraFetch<{ ok: boolean; runtime: AnalyzerRuntime | null }>(`/instruments/${id}/restart`, {
    method: 'POST',
  });
}

export function listProfiles(): Promise<AnalyzerProfile[]> {
  return astraFetch<AnalyzerProfile[]>('/profiles');
}

/** Ενεργά tunnels (ngrok) που ανιχνεύει το astra. */
export function listTunnels(): Promise<AnalyzerTunnel[]> {
  return astraFetch<AnalyzerTunnel[]>('/tunnels');
}

// ── Μονάδες υγείας & πίνακας σύνδεσης εξετάσεων ──────────────

export function listUnits(): Promise<HealthUnit[]> {
  return astraFetch<HealthUnit[]>('/units');
}

export function createUnit(input: { code: string; name: string }): Promise<HealthUnit> {
  return astraFetch<HealthUnit>('/units', { method: 'POST', body: JSON.stringify(input) });
}

export function listUnitExams(unitId: string): Promise<UnitExam[]> {
  return astraFetch<UnitExam[]>(`/units/${unitId}/exams`);
}

export function addUnitExam(unitId: string, examMappingId: string): Promise<UnitExam> {
  return astraFetch<UnitExam>(`/units/${unitId}/exams`, {
    method: 'POST',
    body: JSON.stringify({ examMappingId }),
  });
}

export async function removeUnitExam(unitId: string, examMappingId: string): Promise<void> {
  await astraFetch<unknown>(`/units/${unitId}/exams/${examMappingId}`, { method: 'DELETE' });
}

export function listExamMappings(query?: string): Promise<ExamMapping[]> {
  const suffix = query?.trim() ? `?query=${encodeURIComponent(query.trim())}` : '';
  return astraFetch<ExamMapping[]>(`/exam-mappings${suffix}`);
}

export function getWorklist(instrumentId: string): Promise<{ items: WorklistItem[] }> {
  return astraFetch<{ items: WorklistItem[] }>(`/instruments/${instrumentId}/worklist`);
}

/** Συγχρονισμός μονάδων/μελών από τα στοιχεία φορέα του ΗΔΥΚΑ. */
export function syncUnitsFromHdyka(): Promise<UnitSyncResult> {
  return astraFetch<UnitSyncResult>('/units/sync', { method: 'POST' });
}

/** Χρήστες της εφαρμογής (neon_auth) για ανάθεση σε μονάδα. */
export function listDirectoryUsers(query?: string): Promise<DirectoryUser[]> {
  const suffix = query?.trim() ? `?query=${encodeURIComponent(query.trim())}` : '';
  return astraFetch<DirectoryUser[]>(`/users${suffix}`);
}

export function listUnitMembers(unitId: string): Promise<UnitMember[]> {
  return astraFetch<UnitMember[]>(`/units/${unitId}/users`);
}

export function assignUnitMember(
  unitId: string,
  user: { userId: string; userName?: string | null; userEmail?: string | null },
): Promise<UnitMember> {
  return astraFetch<UnitMember>(`/units/${unitId}/users`, {
    method: 'POST',
    body: JSON.stringify(user),
  });
}

export async function removeUnitMember(unitId: string, userId: string): Promise<void> {
  await astraFetch<unknown>(`/units/${unitId}/users/${userId}`, { method: 'DELETE' });
}

/** Global default allow-list (fallback για αναλυτές χωρίς δική τους λίστα). */
export function fetchSecurityPolicy(): Promise<AnalyzerSecurityPolicy> {
  return astraFetch<AnalyzerSecurityPolicy>('/security');
}

/** Χωρίζει comma/newline separated λίστα σε καθαρό array. */
export function parseAllowedIps(value: string): string[] {
  return value
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function listMessages(instrumentId: string, limit = 200): Promise<AnalyzerMessage[]> {  return astraFetch<AnalyzerMessage[]>(
    `/messages?instrumentId=${encodeURIComponent(instrumentId)}&limit=${limit}`,
  );
}

export function formatEndpoint(analyzer: Pick<Analyzer, 'mode' | 'host' | 'port'>): string {
  return analyzer.mode === 'client'
    ? `${analyzer.host || '—'}:${analyzer.port}`
    : `0.0.0.0:${analyzer.port}`;
}
