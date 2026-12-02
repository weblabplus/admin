'use client';

import { adminFetch } from '@/lib/api';

export interface SyncProgress {
  page: number;
  totalPages: number;
  count: number;
}

export interface CatalogSyncState {
  loaded: boolean;
  size: number;
  syncing: boolean;
  progress: SyncProgress;
}

export interface ExamParametersStatus {
  examCount: number;
  parameterCount: number;
  examsWithParameters?: number;
  lastSyncedAt?: string | null;
  syncing: boolean;
  progress: {
    phase: string;
    page: number;
    totalPages: number;
    count: number;
  };
  lastResult?: {
    parameters: number;
    exams: number;
    fromLoincRelations: number;
    unmatchedRelations: number;
  } | null;
  lastError?: string | null;
}

export interface SyncStatus {
  examCatalog: CatalogSyncState;
  examLoinc: CatalogSyncState;
  examParameters?: ExamParametersStatus;
}

export async function getSyncStatus(): Promise<SyncStatus> {
  return adminFetch<SyncStatus>('/admin/sync/status');
}

export async function startCatalogSync(offset?: number): Promise<{ message: string }> {
  return adminFetch('/admin/sync/exam-catalog', {
    method: 'POST',
    body: JSON.stringify({ offset }),
  });
}

export async function startLoincSync(): Promise<{ message: string }> {
  return adminFetch('/admin/sync/exam-loinc', { method: 'POST' });
}

export async function startParametersSync(): Promise<{ message: string }> {
  return adminFetch('/admin/sync/exam-parameters', { method: 'POST' });
}
