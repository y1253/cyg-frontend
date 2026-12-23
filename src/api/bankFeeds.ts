import { http } from './client';

/**
 * step11 (2026-11-23): a company's bank connections, kept by the CUSTOMER app in the
 * company's book (`/api/companies/:id/customer-bank-feeds`, proxied to the customer API) —
 * the same connections the customer sees on cygfinance.com.
 */
export interface BankAccount {
  id: number;
  name: string;
  mask: string | null;
  kind: string;
  /** The folder (account) its transactions are filed under. */
  accountName: string;
  currency: string | null;
  currentBalance: number | null;
  /** YYYY-MM-DD — the first day filed; null = all the history there is. */
  startDate: string | null;
  /** The QuickBooks account its transactions go to; null = found or made at the first send. */
  qboAccountId?: string | null;
}

export type QboAccountType = 'Bank' | 'Credit Card';

/** Request #46 (2026-12-22): the QuickBooks accounts a bank can post to. */
export interface QboBankAccounts {
  /** false = QuickBooks is not connected or cannot be read (`reason`). */
  connected: boolean;
  reason: string | null;
  accounts: Array<{
    id: string;
    name: string;
    acctNum: string | null;
    type: string;
    /** The connected bank account that posts to it now. */
    usedBy: { id: number; name: string } | null;
  }>;
  /** Request #48: bank account id → QuickBooks account id → its transactions already there. */
  sent?: Record<number, Record<string, number>>;
}

/** One account as the setup dialog saves it. */
export interface BankAccountSetup {
  id: number;
  startDate: string | null;
  /** Absent = as it is; null = automatic. */
  qboAccountId?: string | null;
  qboCreate?: { name: string; type: QboAccountType };
  /** Request #48: the transactions already sent move to the picked account too. */
  moveSent?: boolean;
}

export interface BankItem {
  id: number;
  institutionName: string | null;
  status: 'ACTIVE' | 'LOGIN_REQUIRED' | 'ERROR' | 'REMOVED';
  error: string | null;
  errorDetail: string | null;
  historyDone: boolean;
  lastSyncAt: string | null;
  createdAt: string;
  /** null = the start dates were never confirmed — nothing is filed until they are. */
  setupAt: string | null;
  syncing: boolean;
  refreshNote?: string | null;
  newAccounts: boolean;
  /** YYYY-MM-DD — the oldest day Plaid can give. */
  earliestDate: string;
  accounts: BankAccount[];
}

const base = (companyId: number) => `/api/companies/${companyId}/customer-bank-feeds`;

export function fetchBankConfig(token: string, companyId: number) {
  return http<{ enabled: boolean }>({
    url: `${base(companyId)}/config`,
    token,
    errorMessage: 'Failed to load bank feeds',
  });
}

export function fetchBankItems(token: string, companyId: number) {
  return http<BankItem[]>({ url: base(companyId), token, errorMessage: 'Failed to load bank feeds' });
}

/** `itemId` = sign in to that bank again; `chooseAccounts` = pick its shared accounts again. */
export function createBankLinkToken(
  token: string,
  companyId: number,
  itemId?: number,
  chooseAccounts = false,
) {
  const q = new URLSearchParams();
  if (itemId) q.set('itemId', String(itemId));
  if (chooseAccounts) q.set('accounts', '1');
  return http<{ linkToken: string }>({
    method: 'POST',
    url: `${base(companyId)}/link-token${q.size ? `?${q}` : ''}`,
    token,
    errorMessage: 'Could not start the bank connection',
  });
}

export function exchangeBankToken(token: string, companyId: number, publicToken: string) {
  return http<BankItem>({
    method: 'POST',
    url: `${base(companyId)}/exchange`,
    data: { publicToken },
    token,
    errorMessage: 'Could not connect the bank',
  });
}

export function bankReconnected(token: string, companyId: number, itemId: number) {
  return http<BankItem>({
    method: 'POST',
    url: `${base(companyId)}/${itemId}/reconnected`,
    token,
    errorMessage: 'Could not update the connection',
  });
}

export function fetchQboBankAccounts(token: string, companyId: number) {
  return http<QboBankAccounts>({
    url: `${base(companyId)}/qbo-accounts`,
    token,
    errorMessage: 'Failed to load the QuickBooks accounts',
  });
}

export function setBankAccounts(
  token: string,
  companyId: number,
  itemId: number,
  accounts: BankAccountSetup[],
) {
  return http<BankItem>({
    method: 'PUT',
    url: `${base(companyId)}/${itemId}/accounts`,
    data: { accounts },
    token,
    errorMessage: 'Could not save the account setup',
  });
}

export function syncBankItem(token: string, companyId: number, itemId: number) {
  return http<BankItem>({
    method: 'POST',
    url: `${base(companyId)}/${itemId}/sync`,
    token,
    errorMessage: 'Could not refresh the bank',
  });
}

export function disconnectBankItem(token: string, companyId: number, itemId: number) {
  return http<void>({
    method: 'DELETE',
    url: `${base(companyId)}/${itemId}`,
    token,
    errorMessage: 'Failed to disconnect the bank',
  });
}
