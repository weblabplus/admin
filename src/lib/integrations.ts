'use client';

import { adminFetch } from '@/lib/api';

export type IntegrationStatus = 'ok' | 'degraded' | 'error' | 'not_configured';

export interface IntegrationConfigItem {
  label: string;
  value: string;
}

export interface IntegrationUsageItem {
  label: string;
  value: string;
  hint?: string;
}

export interface IntegrationCheck {
  id: string;
  name: string;
  group: string;
  description: string;
  status: IntegrationStatus;
  message?: string;
  latencyMs: number | null;
  checkedAt: string;
  config: IntegrationConfigItem[];
  usage: IntegrationUsageItem[];
  docsUrl?: string;
}

export const STATUS_LABELS: Record<IntegrationStatus, string> = {
  ok: 'Σε λειτουργία',
  degraded: 'Μερική λειτουργία',
  error: 'Σφάλμα',
  not_configured: 'Δεν έχει ρυθμιστεί',
};

/** Σταθερή σειρά εμφάνισης των ομάδων */
export const GROUP_ORDER = ['Εφαρμογές', 'ΗΔΥΚΑ', 'Microanalysi', 'Υπηρεσίες', 'Άλλα'];

export async function fetchIntegrations(refresh = false): Promise<IntegrationCheck[]> {
  const data = await adminFetch<{ integrations: IntegrationCheck[] }>(
    `/admin/integrations${refresh ? '?refresh=1' : ''}`
  );
  return data.integrations;
}
