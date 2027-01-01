import { http, httpBlob } from './client';
import type { CategoryType } from './customerNames';

/**
 * step9 (2026-12-24): a company's own QuickBooks books, kept by the internal API
 * (`/api/companies/:id/quickbooks-books`). Every change is written to QuickBooks at once.
 */
export interface QbTransferResult {
  transactions: number;
  names: number;
  splitNames: number;
  made: string[];
  moved: number;
  madeTopLevel: number;
  /** What stays as it is in QuickBooks, and why. */
  skipped: string[];
}

export interface QbRun {
  kind: 'TURN_ON' | 'SYNC';
  running: boolean;
  note: string;
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
  result: QbTransferResult | null;
  sync: { created: number; updated: number; removed: number } | null;
}

export interface QbBooksStatus {
  connected: boolean;
  /** Since when the books are on; null = off. */
  on: string | null;
  /** Closed accounts opened for a change that did not end as they were. */
  accountNotes?: string[];
  /** YYYY-MM-DD — the first day brought in. */
  since: string | null;
  lastPulledAt: string | null;
  /** QuickBooks is being read in the background: someone opened the data, or it told us of a change. */
  checking: boolean;
  transactions: number;
  failed: number;
  /** Receipts that wait for staff. */
  receipts: number;
  /** Changes to deposits already in QuickBooks are switched off on the server. */
  depositsHeld: boolean;
  run: QbRun | null;
  /** Transactions still being updated after an edit. */
  job: { label: string; done: number; total: number } | null;
  /** How the last merge of two names ended. */
  merge: QbMergeResult | null;
}

export interface QbMergeResult {
  from: string;
  into: string;
  moved: number;
  /** The old name is inactive in QuickBooks now. */
  closed: boolean;
  notes: string[];
  finishedAt: string;
}

export interface QbMergePreview {
  from: string;
  into: string;
  category: string | null;
  moves: number;
  stays: Array<{ count: number; why: string }>;
  /** Request #82: what the moved ones get from the target; `value` null = it is taken off. */
  fields: Array<{ label: string; value: string | null }>;
  /** How many keep a sales tax code the target does not have. */
  keepTax: number;
  /** How many keep their own fields (split, or with products). */
  keepOwn: number;
  /** Split ones that could join it on every line, and whether they do. */
  splits: number;
  joinSplits: boolean;
  /** Their lines are in other categories: joining loses that split. */
  splitsDiffer: boolean;
  /** Request #91: closed accounts opened for this and closed again; `balance` null = not read. */
  closedAccounts?: Array<{ name: string; balance: number | null }>;
}

/** Request #67: a description given to another name. */
export interface QbRuleMovePreview {
  name: string;
  /** QuickBooks has no such name: it is made. */
  isNew: boolean;
  moves: number;
  stays: Array<{ count: number; why: string }>;
}

export interface QbPart {
  category: string;
  amount: number;
  description: string;
  className: string | null;
  taxCode: string | null;
}

export interface QbTransaction {
  id: number;
  date: string | null;
  name: string | null;
  /** Vendor | Customer | Employee */
  nameType: string | null;
  /** Active in QuickBooks. */
  nameActive: boolean;
  description: string;
  bankDescription: string | null;
  category: string;
  /** + = money in. */
  amount: number;
  account: string | null;
  type: string | null;
  docNumber: string | null;
  className: string | null;
  locationName: string | null;
  customerName: string | null;
  taxCode: string | null;
  customFields: Array<{ id: string; name: string; value: string }> | null;
  source: string;
  /** Request #70: the uploaded file it was entered from or matched to. */
  attachmentId: number | null;
  /** Request #74: how many files it has. */
  files: number;
  /** Why it cannot be changed here; null = it can. */
  locked: string | null;
  qbo: { id: string | null; status: string; error: string | null; syncedAt: string | null };
  /** Every part of a split; empty = one category. */
  parts: QbPart[];
}

export interface QbOption {
  id: string;
  name: string;
}

export interface QbOptions {
  categories: Array<{ name: string; type: string }>;
  classes: QbOption[];
  locations: QbOption[];
  customers: QbOption[];
  taxCodes: QbOption[];
  /** Request #62: the custom fields seen on the books' transactions, with their values. */
  customFields: Array<{ id: string; name: string; values: string[] }>;
  names: string[];
}

export interface QbTransactionEdit {
  name?: string;
  category?: string;
  scope?: 'ALWAYS' | 'ONCE';
  memo?: string;
  /** null = take it off. */
  classId?: string | null;
  locationId?: string | null;
  customerId?: string | null;
  taxCodeId?: string | null;
  /** null / '' = clear it. */
  customFields?: Array<{ id: string; name?: string; value: string | null }>;
}

/** Request #78: a name's custom fields — ONE value of each (ids; null = none; absent = leave). */
export interface QbNameFieldsEdit {
  classId?: string | null;
  locationId?: string | null;
  taxCodeId?: string | null;
  customFields?: Array<{ id: string; name?: string; value: string | null }>;
}

/** The custom fields a name has, as saved (one value of each). */
export interface QbSetFields {
  class: { id: string | null; name: string } | null;
  taxCode: { id: string | null; name: string } | null;
  location: { id: string | null; name: string } | null;
  custom: Array<{ id: string; name: string; value: string }>;
}

/** Request #79: what a NEW name made from "Belongs to" is given. */
export interface QbNewNameSettings extends QbNameFieldsEdit {
  type: 'Vendor' | 'Customer' | 'Employee';
  /** Every moved transaction gets it; absent = each keeps its own. */
  category?: string;
}

export interface QbRule {
  key: string;
  nameId: number;
  subNameId: number | null;
  name: string;
  category: string | null;
  isMix: boolean;
  /** Request #86: what a "-mix"'s lines are filed under; null for an ordinary name. */
  categories: QbFieldValue | null;
  /** null = it shares its name with no other. */
  primary: boolean | null;
  type: string | null;
  /** Active in QuickBooks. */
  active: boolean;
  /** Request #92: its currency in QuickBooks; null = not known. */
  currency: string | null;
  /** What is in QuickBooks under it. */
  count: number;
  /** Request #83: what those add up to (+ = money in). */
  total: number;
  /** Bank rows filed under it that are not in QuickBooks (yet). */
  waiting: number;
  /** Request #74: how many files its transactions have. */
  files: number;
  last: string | null;
  /** The old name of a business that now has one per category, with no category of its own. */
  leftover: boolean;
  /** Request #60: what its transactions carry — the most used value and how many differ. */
  fields: QbNameFields;
  /** Request #78: its own custom fields, as saved; null = none saved yet. */
  setFields: QbSetFields | null;
  rules: QbDescription[];
}

export interface QbFieldValue {
  /** '' = none. */
  value: string;
  /** How many transactions carry `value`. */
  count: number;
  others: number;
  /** Every value of a "-mix"; '' = lines with none. */
  values?: string[];
}

export interface QbNameFields {
  class: QbFieldValue | null;
  taxCode: QbFieldValue | null;
  location: QbFieldValue | null;
  customer: QbFieldValue | null;
  /** By the custom field's name. */
  custom: Record<string, QbFieldValue>;
}

export interface QbDescription {
  id: number;
  kind: 'DESCRIPTION' | 'CONTAINS';
  text: string;
  /** Several names of the business have it: the primary gets the transaction. */
  shared: boolean;
}

/** One row of the Rules tab. */
export type QbNameRef = Pick<QbRule, 'nameId' | 'subNameId'>;

/** `type` none = no name; `active` = in QuickBooks. Absent = all. */
export interface QbNameFilter {
  type?: 'Customer' | 'Vendor' | 'Employee' | 'none';
  active?: 'yes' | 'no';
}
export interface QbSort<T extends string> {
  sort: T;
  dir: 'asc' | 'desc';
}
export type QbTransactionSort = 'date' | 'name' | 'category' | 'amount' | 'account';
export type QbRuleSort = 'name' | 'category' | 'count' | 'total';

export interface QbTransactionView extends QbNameFilter, Partial<QbSort<QbTransactionSort>> {
  q?: string;
  filter?: 'failed';
  /** Only what is under one row of the Rules tab. */
  under?: QbNameRef;
}
export interface QbRuleView extends QbNameFilter, Partial<QbSort<QbRuleSort>> {
  q?: string;
  /** With transactions or without — filtered on the server, before paging. */
  used?: 'yes' | 'no';
}

export interface QbBankAccount {
  id: number;
  name: string;
  mask: string | null;
  type: string;
  currency: string | null;
  currentBalance: number | null;
  startDate: string | null;
  qboAccountId: string | null;
  suggestedQboAccountId: string | null;
}

export interface QbBankItem {
  id: number;
  institutionName: string | null;
  status: 'ACTIVE' | 'LOGIN_REQUIRED' | 'ERROR' | 'REMOVED';
  error: string | null;
  historyDone: boolean;
  lastSyncAt: string | null;
  syncing: boolean;
  accounts: QbBankAccount[];
}

export interface QbBanks {
  configured: boolean;
  items: QbBankItem[];
  /** The first day a bank can start: older rows cannot be checked against QuickBooks. */
  minStart: string;
  today: string;
  choices: Array<{ id: string; name: string; type: string }>;
}

export interface QbBankSetup {
  id: number;
  startDate: string | null;
  qboAccountId: string | null;
  create?: boolean;
}

/** How many other transactions are being updated after the answer. */
export interface QbFollowing {
  following: number;
  /** Custom fields QuickBooks did not keep (an edit only). */
  notSaved?: string[];
  /** Transactions of a "-mix" left as they are, and why (request #88). */
  skipped?: Array<{ count: number; why: string }>;
}

const base = (companyId: number) => `/api/companies/${companyId}/quickbooks-books`;
const feeds = (companyId: number) => `/api/bank-feeds/companies/${companyId}`;

export const fetchQbStatus = (companyId: number) =>
  http<QbBooksStatus>({ url: `${base(companyId)}/status`, errorMessage: 'Failed to load the QuickBooks books' });

export const turnOnQb = (companyId: number, since: string | null) =>
  http<QbRun>({ method: 'POST', url: `${base(companyId)}/turn-on`, data: { since }, errorMessage: 'Could not turn it on' });

export const turnOffQb = (companyId: number) =>
  http<void>({ method: 'POST', url: `${base(companyId)}/turn-off`, errorMessage: 'Could not turn it off' });

export const syncQb = (companyId: number) =>
  http<QbRun>({ method: 'POST', url: `${base(companyId)}/sync`, errorMessage: 'Could not sync from QuickBooks' });

/** Sync, with every transaction that could not be moved tried again. */
export const retryFailedQb = (companyId: number) =>
  http<QbRun>({ method: 'POST', url: `${base(companyId)}/retry-failed`, errorMessage: 'Could not try them again' });

export const fetchQbOptions = (companyId: number) =>
  http<QbOptions>({ url: `${base(companyId)}/options`, errorMessage: 'Failed to load the QuickBooks lists' });

export const fetchQbTransactions = (
  companyId: number,
  offset: number,
  { q, filter, under, ...view }: QbTransactionView,
) =>
  http<{ rows: QbTransaction[]; nextOffset: number | null; checking: boolean }>({
    url: `${base(companyId)}/transactions`,
    params: {
      offset,
      ...(q ? { q } : {}),
      ...(filter ? { filter } : {}),
      ...view,
      ...(under ? { nameId: under.nameId } : {}),
      ...(under?.subNameId ? { subNameId: under.subNameId } : {}),
    },
    errorMessage: 'Failed to load the transactions',
  });

export const createQbCategory = (companyId: number, data: { name: string; type: CategoryType }) =>
  http<{ name: string; type: string; existing: boolean }>({
    method: 'POST',
    url: `${base(companyId)}/categories`,
    data,
    errorMessage: 'QuickBooks did not take the category',
  });

export const editQbTransaction = (companyId: number, id: number, data: QbTransactionEdit) =>
  http<QbFollowing>({
    method: 'PATCH',
    url: `${base(companyId)}/transactions/${id}`,
    data,
    errorMessage: 'QuickBooks did not take the change',
  });

export const splitQbTransaction = (
  companyId: number,
  id: number,
  lines: Array<{ category: string; amount: number; description?: string }>,
) =>
  http<QbFollowing>({
    method: 'PUT',
    url: `${base(companyId)}/transactions/${id}/split`,
    data: { lines },
    errorMessage: 'QuickBooks did not take the split',
  });

export const retryQbTransaction = (companyId: number, id: number) =>
  http<QbFollowing>({
    method: 'POST',
    url: `${base(companyId)}/transactions/${id}/retry`,
    errorMessage: 'It could not be sent again',
  });

export const fetchQbRules = (companyId: number, offset: number, { q, ...view }: QbRuleView) =>
  http<{
    rows: QbRule[];
    total: number;
    nextOffset: number | null;
    checking: boolean;
    customFieldNames: string[];
    /** Request #92: every currency the names of the whole list have. */
    currencies: string[];
  }>({
    url: `${base(companyId)}/rules`,
    params: { offset, ...(q ? { q } : {}), ...view },
    errorMessage: 'Failed to load the rules',
  });

export const editQbName = (
  companyId: number,
  row: Pick<QbRule, 'nameId' | 'subNameId'>,
  data: { name?: string; category?: string } & QbNameFieldsEdit,
) =>
  http<QbFollowing>({
    method: 'PATCH',
    url: row.subNameId
      ? `${base(companyId)}/sub-names/${row.subNameId}`
      : `${base(companyId)}/names/${row.nameId}`,
    data,
    errorMessage: 'QuickBooks did not take the change',
  });

/** Request #64: inactive, or active again — in QuickBooks too. */
export const setQbNameActive = (companyId: number, row: QbNameRef, active: boolean) =>
  http<void>({
    method: 'PATCH',
    url: `${base(companyId)}/names/active`,
    data: { nameId: row.nameId, ...(row.subNameId ? { subNameId: row.subNameId } : {}), active },
    errorMessage: 'QuickBooks did not take the change',
  });

/**
 * Request #84: the bank account's month a transaction is in, as a PDF in a new tab. The tab opens
 * BEFORE the wait, so a popup blocker still counts the click.
 */
export async function openQbStatement(companyId: number, transactionId: number): Promise<void> {
  const tab = window.open('', '_blank');
  if (tab) tab.document.title = 'Bank statement…';
  try {
    const blob = await httpBlob({
      url: `${base(companyId)}/transactions/${transactionId}/statement`,
      errorMessage: 'The statement could not be made',
    });
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}

export const setQbPrimary = (companyId: number, subNameId: number) =>
  http<void>({
    method: 'POST',
    url: `${base(companyId)}/sub-names/${subNameId}/primary`,
    errorMessage: 'Could not make it the primary one',
  });

export const addQbRule = (
  companyId: number,
  data: { matchType: 'DESCRIPTION' | 'CONTAINS'; text: string; nameId: number; subNameId?: number; take?: boolean },
) =>
  http<void>({ method: 'POST', url: `${base(companyId)}/rules`, data, errorMessage: 'Could not add the rule' });

export const editQbRule = (
  companyId: number,
  ruleId: number,
  data: { matchType: 'DESCRIPTION' | 'CONTAINS'; text: string; onlySubNameId?: number; take?: boolean },
) =>
  http<void>({
    method: 'PATCH',
    url: `${base(companyId)}/rules/${ruleId}`,
    data,
    errorMessage: 'Could not change the description',
  });

/** What giving a description to another name moves; changes nothing. */
export const previewQbRuleMove = (companyId: number, ruleId: number, name: string) =>
  http<QbRuleMovePreview>({
    method: 'POST',
    url: `${base(companyId)}/rules/${ruleId}/move/preview`,
    data: { name },
    errorMessage: 'The name could not be checked',
  });

export const moveQbRule = (
  companyId: number,
  ruleId: number,
  name: string,
  settings?: QbNewNameSettings,
) =>
  http<QbFollowing>({
    method: 'POST',
    url: `${base(companyId)}/rules/${ruleId}/move`,
    data: { name, ...(settings ? { settings } : {}) },
    errorMessage: 'The description could not be moved',
  });

const mergeBody = (from: QbNameRef, into: QbNameRef, joinSplits?: boolean) => {
  const ref = (r: QbNameRef) => ({
    nameId: r.nameId,
    ...(r.subNameId ? { subNameId: r.subNameId } : {}),
  });
  return {
    from: ref(from),
    into: ref(into),
    ...(joinSplits === undefined ? {} : { joinSplits }),
  };
};

/** What the merge would do; changes nothing. No `joinSplits` = the server's own choice. */
export const previewQbMerge = (
  companyId: number,
  from: QbNameRef,
  into: QbNameRef,
  joinSplits?: boolean,
) =>
  http<QbMergePreview>({
    method: 'POST',
    url: `${base(companyId)}/names/merge/preview`,
    data: mergeBody(from, into, joinSplits),
    errorMessage: 'The names could not be checked',
  });

export const mergeQbNames = (
  companyId: number,
  from: QbNameRef,
  into: QbNameRef,
  joinSplits: boolean,
) =>
  http<QbFollowing>({
    method: 'POST',
    url: `${base(companyId)}/names/merge`,
    data: mergeBody(from, into, joinSplits),
    errorMessage: 'The names could not be merged',
  });

export const removeQbRule = (companyId: number, ruleId: number) =>
  http<void>({ method: 'DELETE', url: `${base(companyId)}/rules/${ruleId}`, errorMessage: 'Could not remove the rule' });

export const fetchQbBanks = (companyId: number) =>
  http<QbBanks>({ url: `${base(companyId)}/banks`, errorMessage: 'Failed to load the banks' });

export const setupQbBank = (companyId: number, itemId: number, accounts: QbBankSetup[]) =>
  http<QbBanks>({
    method: 'PUT',
    url: `${base(companyId)}/banks/${itemId}`,
    data: { accounts },
    errorMessage: 'Could not save the bank setup',
  });

export const createQbBankLink = (companyId: number, itemId?: number) =>
  http<{ linkToken: string }>({
    method: 'POST',
    url: `${feeds(companyId)}/link-token`,
    data: itemId ? { itemId } : {},
    errorMessage: 'Could not start the bank connection',
  });

export const exchangeQbBank = (companyId: number, publicToken: string) =>
  http<{ id: number }>({
    method: 'POST',
    url: `${feeds(companyId)}/exchange`,
    data: { publicToken },
    errorMessage: 'Could not connect the bank',
  });

export const syncQbBank = (itemId: number) =>
  http<unknown>({ method: 'POST', url: `/api/bank-feeds/items/${itemId}/sync`, errorMessage: 'Could not refresh the bank' });

export const disconnectQbBank = (itemId: number) =>
  http<unknown>({ method: 'DELETE', url: `/api/bank-feeds/items/${itemId}`, errorMessage: 'Could not disconnect the bank' });
