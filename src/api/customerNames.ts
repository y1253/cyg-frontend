import { fetchWithAuth } from './client';
import type { BankCell, BankColumn } from './bankTransactions';

/**
 * 2026-11-27: the customer site's Names-tab view for one company's book, for the Rules tab's
 * name editor (`GET /api/companies/:id/customer-rules/names-full`). Shapes mirror the
 * customer API's `NamesView`, `SubNameView`, `TaxSettingsView` and custom-column views.
 */
export type NameFieldKind = 'PHONE' | 'EMAIL' | 'ADDRESS' | 'WEBSITE' | 'NOTE' | 'TEXT';

export interface NameField {
  kind: NameFieldKind;
  label: string;
  value: string;
}

export interface NameDescription {
  key: string;
  description: string;
  category: string;
  rows: number;
  rule: {
    id: number;
    matchType: 'DESCRIPTION' | 'CONTAINS';
    matchKey: string;
    text: string;
    subName?: string;
  } | null;
  exceptions: Array<{ name: string; rows: number }>;
}

export interface NameContains {
  key: string;
  text: string;
  category: string | null;
  rows: number;
}

export interface FullName {
  name: string;
  category: string;
  rows: number;
  total: number;
  agencyIds: number[];
  agencyAlone: boolean;
  descriptions: NameDescription[];
  followsContains: NameContains[];
  group: string;
  /**
   * step11 part 6: the QuickBooks payee type it is linked to, and whether that fixes its
   * group (the company's push is on — a Vendor cannot become a Customer in QuickBooks).
   */
  qboType?: string | null;
  groupLocked?: boolean;
  ruleKey: string;
  unclarified?: true;
  fields: NameField[];
}

export interface FullSubName {
  id: number;
  parent: string;
  name: string;
  category: string;
  rows: number;
  total: number;
  group: string | null;
  fields: NameField[];
  renamed: boolean;
  ownAgencies: boolean;
  agencyIds: number[];
  agencyAlone: boolean;
  /** step11 part 6: its QuickBooks type (its own link, else its name's) and the group lock. */
  qboType?: string | null;
  groupLocked?: boolean;
}

export interface NameGroup {
  key: string;
  label: string;
  id?: number;
}

export interface SplitRule {
  id: number;
  name: string;
  rates: Array<{ kind: string; mode: 'PERCENT' | 'FIXED'; rate: number; amount: number | null }>;
  category: string | null;
  active: boolean;
  groupId: number | null;
}

export interface SplitGroup {
  id: number;
  name: string;
  active: boolean;
  agencyIds: number[];
}

export interface NameAnswer extends BankCell {
  columnId: number;
  name: string | null;
  subNameId: number | null;
}

/** step8 (2026-12-03): what a rename did in QuickBooks (absent = nothing linked there). */
export type QboRenameResult = { renamed: true } | { renamed: false; reason: string };

export interface NamesFull {
  quickbooks?: QboRenameResult;
  names: {
    names: FullName[];
    groups: NameGroup[];
    subDescriptions: Record<number, NameDescription[]>;
    subContains: Record<number, NameContains[]>;
  };
  subNames: FullSubName[];
  tax: { agencies: SplitRule[]; groups: SplitGroup[] };
  columns: BankColumn[];
  nameAnswers: NameAnswer[];
}

/** An error the customer API gave, with its HTTP status (409 = linked to another name). */
export class NamesApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const base = (companyId: number) => `/api/companies/${companyId}/customer-rules`;

async function call(token: string, url: string, init: RequestInit, fallback: string) {
  const res = await fetchWithAuth(token, url, init);
  const body = (await res.json().catch(() => null)) as
    | (NamesFull & { message?: string | string[] })
    | null;
  if (!res.ok) {
    const msg = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new NamesApiError(msg || fallback, res.status);
  }
  return body as NamesFull | null;
}

export function fetchNamesFull(token: string, companyId: number) {
  return call(token, `${base(companyId)}/names-full`, {}, 'Failed to load the names');
}

/**
 * 2026-12-01: one page of the Rules tab's Names list, searched and paged on the customer API
 * (`GET …/customer-rules/names-page?offset&limit&q`). Page 0 also carries `head` (groups,
 * Unclarified) and `staffHead` (what the name editor needs around the list).
 */
export interface NamesPage {
  names: FullName[];
  nextOffset: number | null;
  total: number;
  subNames: FullSubName[];
  subDescriptions: Record<number, NameDescription[]>;
  subContains: Record<number, NameContains[]>;
  head?: { groups: NameGroup[]; unclarified: FullName | null };
  staffHead?: {
    tax: NamesFull['tax'];
    columns: BankColumn[];
    nameAnswers: NameAnswer[];
    count: number;
    orphanRuleIds: number[];
  };
}

/** Null = the company has no cygfinance.com customer. */
export async function fetchNamesPage(
  token: string,
  companyId: number,
  q: string,
  offset: number,
): Promise<NamesPage | null> {
  const qs = new URLSearchParams({ offset: String(offset), limit: '40' });
  if (q) qs.set('q', q);
  const res = await fetchWithAuth(token, `${base(companyId)}/names-page?${qs}`);
  const body = (await res.json().catch(() => null)) as
    | (NamesPage & { message?: string | string[] })
    | null;
  if (!res.ok) {
    const msg = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new NamesApiError(msg || 'Failed to load the names', res.status);
  }
  return body;
}

/** step8 (2026-12-03): a QuickBooks payee type. */
export type PayeeType = 'Customer' | 'Vendor' | 'Employee';
/** step8 part 2: QuickBooks names only — no "not in QuickBooks yet". */
export type PayeeFilter = 'ALL' | PayeeType;

/** A sub-name as the flat list serves it: no parent name (QuickBooks has none). */
export type FlatSubName = Omit<FullSubName, 'parent'>;

/** A book entry a QuickBooks payee stands for — opened in the name editor. */
export type PayeeEntry =
  | { kind: 'name'; name: FullName }
  | { kind: 'sub'; sub: FlatSubName };

/** One row of the QuickBooks-style list — always a live QuickBooks payee. */
export interface PayeeRow {
  key: string;
  displayName: string;
  type: PayeeType;
  qboId: string;
  /** Nothing of the book stands for it yet (no transactions). */
  empty: boolean;
  mix: boolean;
  entries: PayeeEntry[];
  categories: string[];
  rows: number;
  total: number;
}

export interface PayeesPage {
  rows: PayeeRow[];
  nextOffset: number | null;
  total: number;
  subDescriptions: Record<number, NameDescription[]>;
  subContains: Record<number, NameContains[]>;
  head?: {
    connected: boolean;
    reason: string | null;
    counts: Partial<Record<PayeeFilter, number>>;
    groups: NameGroup[];
    tax: NamesFull['tax'];
    columns: BankColumn[];
    nameAnswers: NameAnswer[];
  };
}

/**
 * step8 (2026-12-03, user: "the internal system should look like QuickBooks"): one page of the
 * Names list laid out as QuickBooks lists its payees (`GET …/customer-rules/payees-page`).
 */
export async function fetchPayeesPage(
  token: string,
  companyId: number,
  q: string,
  type: PayeeFilter,
  offset: number,
): Promise<PayeesPage | null> {
  const qs = new URLSearchParams({ offset: String(offset), limit: '40' });
  if (q) qs.set('q', q);
  if (type !== 'ALL') qs.set('type', type);
  const res = await fetchWithAuth(token, `${base(companyId)}/payees-page?${qs}`);
  const body = (await res.json().catch(() => null)) as
    | (PayeesPage & { message?: string | string[] })
    | null;
  if (!res.ok) {
    const msg = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new NamesApiError(msg || 'Failed to load the names', res.status);
  }
  return body;
}

/**
 * step8 part 2: a QuickBooks payee with no transactions gets its (linked) book name, so the name
 * editor opens on it with every option. Answers the name.
 */
export async function adoptPayee(
  token: string,
  companyId: number,
  qboId: string,
): Promise<{ name: string }> {
  return staffCall<{ name: string }>(
    token,
    companyId,
    `/payees/${encodeURIComponent(qboId)}/name`,
    {},
    'Could not open this payee',
  );
}

/** One name-editor change; the answer is the fresh view. */
export function editNames(
  token: string,
  companyId: number,
  method: 'PUT' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body: object,
) {
  return call(
    token,
    `${base(companyId)}${path}`,
    {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    'Could not save the change',
  );
}

/** step8 (2026-12-02): what a category may be — QuickBooks' five account kinds. */
export type CategoryType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'EXPENSE' | 'INCOME';

/** step8: one Rules-tab call answering something other than the names view. */
async function staffCall<T>(
  token: string,
  companyId: number,
  path: string,
  body: object,
  fallback: string,
): Promise<T> {
  const res = await fetchWithAuth(token, `${base(companyId)}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as
    | (T & { message?: string | string[] })
    | null;
  if (!res.ok) {
    const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
    throw new NamesApiError(msg || fallback, res.status);
  }
  return json as T;
}

/** step8: a new category of the book — made in QuickBooks too while sending is on. */
export function createCategory(
  token: string,
  companyId: number,
  input: { name: string; type: CategoryType },
) {
  return staffCall<{ name: string; type: CategoryType; inQuickBooks: boolean }>(
    token,
    companyId,
    '/accounts',
    input,
    'Could not add the category',
  );
}

/** step8: one more option of a dropdown column — a class is made in QuickBooks too. */
export function addColumnOption(
  token: string,
  companyId: number,
  columnId: number,
  label: string,
) {
  return staffCall<{ id: number; label: string; inQuickBooks: boolean }>(
    token,
    companyId,
    `/custom-columns/${columnId}/options`,
    { label },
    'Could not add the option',
  );
}

/** step8: a split rule's In / Out rate, as the customer API takes it. */
export interface SplitRateInput {
  kind: 'SALES' | 'PURCHASE';
  mode: 'PERCENT' | 'FIXED';
  rate?: number;
  amount?: number;
}

/** step8: a new split rule / split group; answers the fresh view and the new id. */
export function createSplit(
  token: string,
  companyId: number,
  path: '/agencies' | '/split-groups',
  body: object,
) {
  return staffCall<NamesFull & { createdId: number }>(
    token,
    companyId,
    path,
    body,
    'Could not save the split rule',
  );
}
