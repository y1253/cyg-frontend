import { http, httpBlob, isHttpError } from './client';
import type { CostRange } from './aiCosts';
import type { CostTotals } from './costs';

const API = '/api';

/**
 * The PUBLIC site's customers (cygfinance.com) — not staff, not client companies. ADMIN
 * only and read-only: the tables belong to the customer app.
 */
export type CustomerAuthType = 'PASSWORD' | 'GOOGLE' | 'PHONE';

/** step12c: where the account was opened; null = before step12c. */
export type CustomerCreatedWith = 'WEB_EMAIL' | 'GOOGLE' | 'SMS' | 'WHATSAPP' | 'CALL';

export interface CustomerSummary {
  id: number;
  name: string;
  /** step12c: null for an account opened by phone that has not added an email. */
  email: string | null;
  authType: CustomerAuthType;
  createdWith?: CustomerCreatedWith | null;
  phone: string | null;
  /** How they prefer to be contacted (set on cygfinance.com, step12); null = not chosen. */
  preferredContact?: 'EMAIL' | 'WHATSAPP' | 'SMS' | 'CALL' | null;
  avatarUrl: string | null;
  /** Signed up. */
  createdAt: string;
  lastLoginAt: string | null;
  deletedAt: string | null;
  salesTaxEnabled: boolean;
  /** Uploaded, not deleted. */
  statementCount: number;
  /** Rows on statements that were read (DONE). */
  transactionCount: number;
  lastUploadAt: string | null;
}

export type StatementStatus =
  | 'UPLOADED'
  | 'PENDING'
  | 'PROCESSING'
  | 'DONE'
  | 'FAILED'
  | 'NEEDS_REVIEW';

export interface CustomerStatement {
  id: number;
  filename: string;
  sizeBytes: number;
  status: StatementStatus;
  error: string | null;
  bankName: string | null;
  accountName: string | null;
  /** `YYYY-MM-DD` — a date, never a moment. */
  periodStart: string | null;
  periodEnd: string | null;
  transactionCount: number;
  /** VERIFIED | UNVERIFIED | MISMATCH — the self-check, never shown to the customer. */
  verification: string | null;
  attempts: number;
  runs: number;
  /** Uploaded. */
  createdAt: string;
  /** Read by the AI. */
  processedAt: string | null;
  deletedAt: string | null;
}

export interface CustomerTaxAgency {
  id: number;
  name: string;
  active: boolean;
  rates: Array<{ kind: 'SALES' | 'PURCHASE'; rate: number }>;
}

export interface CustomerDetail extends Omit<
  CustomerSummary,
  'statementCount' | 'transactionCount' | 'lastUploadAt'
> {
  taxAgencies: CustomerTaxAgency[];
  statements: CustomerStatement[];
}

export interface StatementTransaction {
  id: number;
  pendingDate: string | null;
  postingDate: string | null;
  name: string | null;
  description: string;
  /** Signed: > 0 money in. */
  amount: number;
  balanceAfter: number | null;
  offsetAccount: string;
  debitAccount: string;
  creditAccount: string;
}

/**
 * Why a load failed, in words staff can act on. A 502/503/504 or a dropped connection
 * is the API restarting (a deploy) — that is what showed "Could not load customers" on
 * 2026-11-09, so it says so instead of a bare "failed".
 */
function loadError(what: string, status: number | null): Error {
  if (status === null || status === 502 || status === 503 || status === 504) {
    return new Error('The server is restarting or unreachable. Try again in a moment.');
  }
  if (status === 403) return new Error(`Only admins can see ${what}.`);
  return new Error(`Failed to fetch ${what} (error ${status}).`);
}

async function getJson<T>(token: string, url: string, what: string): Promise<T> {
  try {
    return await http<T>({ url, token });
  } catch (e) {
    throw loadError(what, isHttpError(e) ? e.status : null);
  }
}

export const fetchCustomers = (token: string) =>
  getJson<CustomerSummary[]>(token, `${API}/customers`, 'customers');

/** 2026-12-25: one row of the server-paged list — plus the all-time cost (AI, texts, WhatsApp, calls). */
export interface CustomerListItem extends CustomerSummary {
  totalCostUsd: number;
}

export type CustomerSort = 'newest' | 'oldest' | 'active';

export interface CustomersPage {
  items: CustomerListItem[];
  /** null = the last page. */
  nextOffset: number | null;
  /** The stat cards — only on the first page. */
  stats: { total: number; thisMonth: number; statements: number; transactions: number } | null;
}

/** One page of the Customers list, searched and sorted on the server. */
export const fetchCustomersPage = (
  token: string,
  p: { offset: number; q: string; sort: CustomerSort; limit?: number },
) => {
  const qs = new URLSearchParams({ offset: String(p.offset), limit: String(p.limit ?? 30), sort: p.sort });
  if (p.q.trim()) qs.set('q', p.q.trim());
  return getJson<CustomersPage>(token, `${API}/customers/page?${qs}`, 'customers');
};

/** One OpenAI request made for a customer (`AiUsage`). */
export interface CustomerAiCall {
  id: number;
  createdAt: string;
  feature: string;
  model: string;
  bookId: number | null;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  audioInputTokens: number;
  audioOutputTokens: number;
  audioSeconds: number;
  durationMs: number;
  /** null = the model had no price yet. */
  costUsd: number | null;
}

export interface CustomerAiCallsPage {
  items: CustomerAiCall[];
  nextCursor: number | null;
}

const rangeQs = (qs: URLSearchParams, r: CostRange) => {
  if (r.from) qs.set('from', r.from);
  if (r.to) qs.set('to', r.to);
  return qs;
};

/** The customer's whole cost over the period (AI, texts, WhatsApp, calls). */
export const fetchCustomerUsage = (token: string, id: number, range: CostRange) => {
  const qs = rangeQs(new URLSearchParams(), range).toString();
  return getJson<CostTotals>(token, `${API}/customers/${id}/usage${qs ? `?${qs}` : ''}`, 'usage');
};

/** One page of the customer's AI requests, newest first. */
export const fetchCustomerAiCalls = (
  token: string,
  id: number,
  p: { before: number | null; q: string; range: CostRange },
) => {
  const qs = rangeQs(new URLSearchParams({ limit: '50' }), p.range);
  if (p.before) qs.set('before', String(p.before));
  if (p.q.trim()) qs.set('q', p.q.trim());
  return getJson<CustomerAiCallsPage>(token, `${API}/customers/${id}/usage/ai-calls?${qs}`, 'AI requests');
};

export const fetchCustomer = (token: string, id: number) =>
  getJson<CustomerDetail>(token, `${API}/customers/${id}`, 'customer');

export const fetchStatementTransactions = (
  token: string,
  customerId: number,
  statementId: number,
) =>
  getJson<StatementTransaction[]>(
    token,
    `${API}/customers/${customerId}/statements/${statementId}/transactions`,
    'transactions',
  );

/**
 * Opens the statement PDF in a new tab. The route is guarded, so the bytes come as a
 * blob; the tab is opened BEFORE the await so a popup blocker still counts the click.
 */
export async function openStatementPdf(
  token: string,
  customerId: number,
  statementId: number,
): Promise<void> {
  const tab = window.open('', '_blank');
  try {
    const blob = await httpBlob({
      url: `${API}/customers/${customerId}/statements/${statementId}/file`,
      token,
      errorMessage: 'The original file is no longer available',
      serverMessage: false,
    });
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}
