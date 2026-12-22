import { http } from './client';
import type { CustomColumnType } from '@/lib/custom-columns';

/**
 * step11 (2026-11-23): a company's bank transactions with their name and category, read
 * from the customer API (which categorised them) through `/api/companies/:id/bank-transactions`.
 * step11 part 6 (2026-11-29): with their description (the row's own, else the bank's). A
 * change goes back through the customer API, which also updates QuickBooks.
 */
export interface BankTransactionRow {
  key: string;
  id: number;
  kind: 'transaction' | 'split';
  splitOfId: number | null;
  date: string | null;
  /** step11 part 6: the row's own description (QuickBooks' memo), else the bank's. */
  description: string;
  /** The bank's text when the row has its own description; null = `description` is it. */
  bankDescription: string | null;
  name: string | null;
  subName: string | null;
  category: string;
  amount: number;
  fullAmount: number | null;
  account: string;
  qbo: { id: string | null; syncedAt: string | null; error: string | null } | null;
  /** step11 part 4: its answers in the book's own columns (column id → cell). */
  custom: Record<number, BankCell>;
}

export interface BankCell {
  value: string | null;
  dropDownId: number | null;
}

/** step11 part 4 (2026-11-27): one of the book's own columns (QuickBooks-linked when `qbo`). */
export interface BankColumn {
  id: number;
  name: string;
  type: CustomColumnType;
  minChars: number | null;
  maxChars: number | null;
  required: boolean;
  options: Array<{ id: number; label: string }>;
  qbo: 'CLASS' | 'FIELD' | 'LOCATION' | 'CUSTOMER' | 'TAXCODE' | null;
}

export interface BankTransactionPage {
  rows: BankTransactionRow[];
  nextOffset: number | null;
}

export interface BankCategory {
  name: string;
  type: string;
  custom: boolean;
}

const base = (companyId: number) => `/api/companies/${companyId}/bank-transactions`;

export function fetchBankTransactions(
  token: string,
  companyId: number,
  offset: number,
  q: string,
): Promise<BankTransactionPage> {
  const params = new URLSearchParams({ offset: String(offset), limit: '100' });
  if (q.trim()) params.set('q', q.trim());
  return http({ url: `${base(companyId)}?${params}`, token, errorMessage: 'Failed to load bank transactions' });
}

export function fetchBankCategories(token: string, companyId: number): Promise<BankCategory[]> {
  return http({ url: `${base(companyId)}/categories`, token, errorMessage: 'Failed to load categories' });
}

export async function editBankTransaction(
  token: string,
  companyId: number,
  id: number,
  body: { name?: string; category?: string; scope: 'ALWAYS' | 'ONCE' },
): Promise<void> {
  await http({
    method: 'PATCH',
    url: `${base(companyId)}/${id}`,
    data: body,
    token,
    errorMessage: 'Could not save the change',
  });
}

export function fetchBankColumns(token: string, companyId: number): Promise<BankColumn[]> {
  return http({ url: `${base(companyId)}/custom-columns`, token, errorMessage: 'Failed to load the columns' });
}

/** One cell of a transaction / split; answers the row's cells. */
export function saveBankAnswer(
  token: string,
  companyId: number,
  id: number,
  columnId: number,
  body: { value: string | null; dropDownId: number | null },
): Promise<Record<number, BankCell>> {
  return http({
    method: 'PUT',
    url: `${base(companyId)}/${id}/custom/${columnId}`,
    data: body,
    token,
    errorMessage: 'Could not save the answer',
  });
}

/** step11 part 6: a transaction's own description ('' = back to the bank's); answers it. */
export function saveBankMemo(
  token: string,
  companyId: number,
  id: number,
  memo: string,
): Promise<{ memo: string | null }> {
  return http({
    method: 'PATCH',
    url: `${base(companyId)}/${id}/memo`,
    data: { memo },
    token,
    errorMessage: 'Could not save the description',
  });
}
