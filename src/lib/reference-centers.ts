'use client';

import { adminFetch } from '@/lib/api';

export interface GlobalCenterSettings {
  id: string;
  name: string;
  url: string;
  active: boolean;
  protocol?: string;
  config: {
    resultsUrl: string;
    documentsUrl: string;
    documentsUsername: string;
    hasDocumentsPassword: boolean;
    requestType?: string;
    requiresUser?: boolean;
  };
}

export interface UserCenterEffective {
  senderCode: string;
  action: number;
  requestor: string;
  username: string;
  hasPassword: boolean;
  documentsCode: string;
  barcodeType: string;
  barcodeWidthMm: number;
  barcodeHeightMm: number;
  barcodeShowText: boolean;
  barcodeCopies: number;
}

export interface UserCenterOverride {
  senderCode: string;
  action: number | null;
  requestor: string;
  username: string;
  hasPassword: boolean;
  documentsCode: string;
  barcodeType: string;
  barcodeWidthMm: number | null;
  barcodeHeightMm: number | null;
  barcodeShowText: boolean | null;
  barcodeCopies: number | null;
}

export interface UserCenterSettings {
  id: string;
  name: string;
  active: boolean;
  /** Έχει οριστεί το κέντρο για τον χρήστη; (αν όχι → δεν έχει κέντρο) */
  configured: boolean;
  effective: UserCenterEffective;
  override: UserCenterOverride;
  hasOverride: boolean;
}

export async function listGlobalCenters(): Promise<GlobalCenterSettings[]> {
  const data = await adminFetch<{ centers: GlobalCenterSettings[] }>('/admin/reference-centers');
  return data.centers;
}

export async function saveGlobalCenter(
  centerId: string,
  input: {
    name?: string;
    url?: string;
    active?: boolean;
    config?: {
      resultsUrl?: string;
      documentsUrl?: string;
      documentsUsername?: string;
      documentsPassword?: string;
      requiresUser?: boolean;
    };
  }
): Promise<{ message: string }> {
  return adminFetch(`/reference-centers/${encodeURIComponent(centerId)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function listUserCenters(uid: string): Promise<UserCenterSettings[]> {
  const data = await adminFetch<{ centers: UserCenterSettings[] }>(
    `/admin/users/${encodeURIComponent(uid)}/reference-centers`
  );
  return data.centers;
}

export async function saveUserCenter(
  uid: string,
  centerId: string,
  input: {
    senderCode?: string;
    password?: string;
    action?: number;
    documentsCode?: string;
    barcodeType?: string;
    barcodeWidthMm?: number;
    barcodeHeightMm?: number;
    barcodeShowText?: boolean;
    barcodeCopies?: number;
  }
): Promise<{ message: string }> {
  return adminFetch(
    `/admin/users/${encodeURIComponent(uid)}/reference-centers/${encodeURIComponent(centerId)}`,
    { method: 'PUT', body: JSON.stringify(input) }
  );
}

export async function clearUserCenter(uid: string, centerId: string): Promise<{ message: string }> {
  return adminFetch(
    `/admin/users/${encodeURIComponent(uid)}/reference-centers/${encodeURIComponent(centerId)}`,
    { method: 'DELETE' }
  );
}

export const BARCODE_FORMATS = [
  'CODE128',
  'CODE128A',
  'CODE128B',
  'CODE128C',
  'CODE39',
  'CODE93',
  'EAN13',
  'EAN8',
  'ITF14',
  'ITF',
  'UPC',
  'MSI',
  'pharmacode',
  'codabar',
];
