import { fetchWithAuth } from './client';

const API = '/api';

/**
 * A customer's own bookkeeping rules for ONE company (how cygfinance.com files its rows),
 * shown on the company's "Rules" tab. Every staff user who can open the company sees
 * them; only ADMIN / MANAGER change them. Server: `customer-rules` module, a proxy to the
 * customer API, which re-files the customer's existing rows when a rule changes.
 */
export type RuleMatchType = 'NAME' | 'DESCRIPTION';

export interface CustomerNameRule {
  id: number;
  matchType: RuleMatchType;
  /** The payee (NAME) or the description key (DESCRIPTION) the rule matches. */
  matchKey: string;
  /** A real bank description it matches — the key alone has its digits stripped. */
  example: string | null;
  /** The name it gives; null = leaves the name as it is. */
  name: string | null;
  /** Its own category; null = leaves it (or, with a name, the name's category). */
  category: string | null;
  /** Where the rows end up: its own category, else the name's. */
  effectiveCategory: string | null;
  /** Ledger rows it covers now. */
  rows: number;
  updatedAt: string;
}

export interface CustomerItemRule {
  id: number;
  itemKey: string;
  category: string;
  /** 2026-11-27: merged into this item — its receipt lines are renamed to it. */
  name?: string | null;
  updatedAt: string;
}

/** 2026-11-27: one item on the customer's receipts (dragged onto another to merge). */
export interface CustomerProduct {
  itemKey: string;
  name: string;
  category: string;
  /** Where the category comes from: the customer's rule, the firm memory, or the transaction. */
  source: string;
  rows: number;
  total: number;
}

export interface CustomerCategory {
  name: string;
  /** INCOME | EXPENSE | ASSET | LIABILITY | EQUITY */
  type: string;
  custom: boolean;
}

export interface CustomerRulesView {
  /** step8 (2026-12-03): after a rename — what QuickBooks did (absent = nothing linked there). */
  quickbooks?: { renamed: true } | { renamed: false; reason: string };
  noCustomer: boolean;
  descriptions: CustomerNameRule[];
  names: CustomerNameRule[];
  items: CustomerItemRule[];
  /** Absent from an older API. */
  products?: CustomerProduct[];
  categories: CustomerCategory[];
}

const base = (companyId: number) => `${API}/companies/${companyId}/customer-rules`;

async function asView(res: Response, fallback: string): Promise<CustomerRulesView> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new Error(msg || fallback);
  }
  return res.json() as Promise<CustomerRulesView>;
}

export async function fetchCustomerRules(
  token: string,
  companyId: number,
): Promise<CustomerRulesView> {
  return asView(
    await fetchWithAuth(token, base(companyId)),
    'Failed to load the customer rules',
  );
}

/**
 * 2026-12-01: one page of the Rules tab's Receipt items, searched and paged on the customer
 * API. Page 0 also carries every item's count and the rules of items with no receipt lines.
 */
export interface CustomerItemsPage {
  products: CustomerProduct[];
  nextOffset: number | null;
  total: number;
  count?: number;
  orphanItemRules?: CustomerItemRule[];
}

/** Null = the company has no cygfinance.com customer. */
export async function fetchItemsPage(
  token: string,
  companyId: number,
  q: string,
  offset: number,
): Promise<CustomerItemsPage | null> {
  const qs = new URLSearchParams({ offset: String(offset), limit: '100' });
  if (q) qs.set('q', q);
  const res = await fetchWithAuth(token, `${base(companyId)}/items-page?${qs}`);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new Error(msg || 'Failed to load the receipt items');
  }
  return (await res.json().catch(() => null)) as CustomerItemsPage | null;
}

function send(token: string, url: string, method: 'PUT' | 'DELETE', body: object) {
  return fetchWithAuth(token, url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function saveCustomerNameRule(
  token: string,
  companyId: number,
  rule: {
    matchType: RuleMatchType;
    matchKey: string;
    name: string | null;
    category: string | null;
  },
): Promise<CustomerRulesView> {
  return asView(
    await send(token, `${base(companyId)}/names`, 'PUT', rule),
    'Could not save the rule',
  );
}

export async function removeCustomerNameRule(
  token: string,
  companyId: number,
  rule: { matchType: RuleMatchType; matchKey: string },
): Promise<CustomerRulesView> {
  return asView(
    await send(token, `${base(companyId)}/names`, 'DELETE', rule),
    'Could not remove the rule',
  );
}

export async function saveCustomerItemRule(
  token: string,
  companyId: number,
  rule: { itemKey: string; category: string },
): Promise<CustomerRulesView> {
  return asView(
    await send(token, `${base(companyId)}/items`, 'PUT', rule),
    'Could not save the rule',
  );
}

export async function mergeCustomerItems(
  token: string,
  companyId: number,
  body: { from: string; into: string },
): Promise<CustomerRulesView> {
  return asView(
    await fetchWithAuth(token, `${base(companyId)}/items/merge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    'Could not merge the items',
  );
}

export async function removeCustomerItemRule(
  token: string,
  companyId: number,
  rule: { itemKey: string },
): Promise<CustomerRulesView> {
  return asView(
    await send(token, `${base(companyId)}/items`, 'DELETE', rule),
    'Could not remove the rule',
  );
}

/**
 * step11 part 2 (2026-11-26): one name of the Rules tab's Names list, with its sub-names —
 * dragged onto another to merge (the customer API merges; QuickBooks follows).
 */
export interface CustomerNameSub {
  id: number;
  name: string;
  category: string;
  rows: number;
  total: number;
}

export interface CustomerName {
  name: string;
  category: string;
  rows: number;
  total: number;
  group: string;
  /** Has sub-names: its rows live on them, so it cannot be merged away itself. */
  wrapper: boolean;
  unclarified: boolean;
  subNames: CustomerNameSub[];
}

export type MergeNamesBody =
  | { from: string; into: string }
  | { from: string; intoSubNameId: number }
  | { fromSubNameId: number; into: string }
  | { fromSubNameId: number; intoSubNameId: number };

async function asNames(res: Response, fallback: string): Promise<CustomerName[]> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new Error(msg || fallback);
  }
  return res.json() as Promise<CustomerName[]>;
}

export async function fetchCustomerNames(
  token: string,
  companyId: number,
): Promise<CustomerName[]> {
  return asNames(
    await fetchWithAuth(token, `${base(companyId)}/names-list`),
    'Failed to load the names',
  );
}

export async function mergeCustomerNames(
  token: string,
  companyId: number,
  body: MergeNamesBody,
): Promise<CustomerName[]> {
  return asNames(
    await fetchWithAuth(token, `${base(companyId)}/names/merge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    'Could not merge the names',
  );
}
