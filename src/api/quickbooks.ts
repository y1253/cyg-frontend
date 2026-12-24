import { http } from './client';

/** step2.md (2026-11-04): a company's QuickBooks Online connection (Details tab). */
export interface QuickBooksStatus {
  /** The server has the Intuit app's keys. */
  configured: boolean;
  connected: boolean;
  companyName: string | null;
  realmId: string | null;
  connectedAt: string | null;
  needsReconnect: boolean;
  lastError: string | null;
  /** step11 (2026-11-23): since when bank transactions are sent to QuickBooks; null = off. */
  updateQuickbooks: string | null;
  /** 2026-12-02: the QuickBooks import started by "Turn on" (with the sync after it); null = never run. */
  importStatus: 'PROCESSING' | 'COMPLETE' | 'FAILED' | null;
  importStatusAt: string | null;
  importError: string | null;
  /** step9 (2026-12-24): the company's own QuickBooks books are on since; null = off. */
  transferOn: string | null;
}

const base = (companyId: number) => `/api/quickbooks/companies/${companyId}`;

export function fetchQuickBooksStatus(
  token: string,
  companyId: number,
): Promise<QuickBooksStatus> {
  return http({ url: `${base(companyId)}/status`, token, errorMessage: 'Failed to load QuickBooks' });
}

export function fetchQuickBooksAuthUrl(
  token: string,
  companyId: number,
): Promise<{ authUrl: string }> {
  return http({ url: `${base(companyId)}/auth-url`, token, errorMessage: 'Could not start the QuickBooks sign-in' });
}

/** step11 (2026-11-23): ADMIN turns "send bank transactions to QuickBooks" on or off. */
export function setUpdateQuickBooks(
  token: string,
  companyId: number,
  on: boolean,
): Promise<QuickBooksStatus> {
  return http({
    method: 'PATCH',
    url: `${base(companyId)}/update-quickbooks`,
    data: { on },
    token,
    errorMessage: 'Failed to change the QuickBooks setting',
  });
}

export function disconnectQuickBooks(token: string, companyId: number): Promise<{ ok: true }> {
  return http({
    method: 'DELETE',
    url: `${base(companyId)}/disconnect`,
    token,
    errorMessage: 'Failed to disconnect QuickBooks',
  });
}
