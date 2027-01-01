import { http, httpBlob } from './client';
import type { ChannelFileSource } from './companyFiles';

/**
 * Requests #69 / #70 (2026-12-29): the files on a company's QuickBooks transactions, its receipts
 * and their products (server: `quickbooks-books/receipts`).
 */
export interface QbFile {
  key: string;
  /** Ours, in the uploads table; null = only QuickBooks has it. */
  uploadId: number | null;
  attachableId: string | null;
  filename: string;
  mimeType: string | null;
  size: number | null;
  note: string | null;
  addedAt: string | null;
  /** Why QuickBooks does not have it. */
  error: string | null;
}

/** Request #75: a file with the transaction it is on. */
export interface QbNameFile extends QbFile {
  transaction: { id: number; date: string | null; description: string; amount: number };
}

/** Whose files: a row of the Rules tab, or one transaction. */
export type QbFilesOf = { nameId: number; subNameId: number | null } | { transactionId: number };

export interface QbLive {
  files: QbFile[];
  filesError: string | null;
  details: {
    paymentType: string | null;
    currency: string | null;
    exchangeRate: number | null;
    total: number | null;
    tax: number | null;
    memo: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
  receipt: { id: number; created: boolean; cardLast4: string | null } | null;
}

export type QbReceiptStatus =
  | 'PENDING'
  | 'READING'
  /** For its bank transaction, until `waitUntil`; then it is entered as a new expense. */
  | 'WAITING'
  | 'REVIEW'
  | 'POSTING'
  | 'POSTED'
  | 'FAILED'
  | 'DISMISSED';

export interface QbReceipt {
  id: number;
  status: QbReceiptStatus;
  /** Why it waits, or what went wrong. */
  reason: string | null;
  vendor: string | null;
  name: string | null;
  date: string | null;
  currency: string | null;
  subtotal: number | null;
  tax: number | null;
  tip: number | null;
  total: number | null;
  isRefund: boolean;
  cardLast4: string | null;
  bookedAmount: number | null;
  payAccountQboId: string | null;
  transactionId: number | null;
  /** It made its transaction; false = it was matched to one of the bank's. */
  created: boolean;
  qboId: string | null;
  transaction: {
    id: number;
    date: string | null;
    name: string | null;
    amount: number;
    account: string | null;
    deleted: boolean;
  } | null;
  attached: boolean;
  /** Staff took its file off the transaction. */
  fileRemoved: boolean;
  attachError: string | null;
  file: {
    uploadId: number;
    filename: string;
    mimeType: string;
    source: string;
    uploadedBy: string | null;
    /** The owner's conversation with the AI it came in. */
    supportConversationId: number | null;
  };
  waitUntil: string | null;
  createdAt: string;
  postedAt: string | null;
}

export interface QbReceiptLine {
  id: number;
  name: string;
  amount: number;
  category: string | null;
  /** RULE | MEMORY | AI | NAME | STAFF */
  from: string | null;
}

export interface QbReceiptCandidate {
  id: number;
  date: string | null;
  name: string | null;
  description: string;
  amount: number;
  account: string | null;
  currency: string;
  why: 'EXACT' | 'TIP' | 'CONVERTED';
  onCard: boolean;
  split: boolean;
  /** It has a receipt already. */
  taken: boolean;
}

export interface QbReceiptDetail extends QbReceipt {
  lines: QbReceiptLine[];
  candidates: QbReceiptCandidate[];
  /** `amount` = the receipt in that account's currency; null = no exchange rate known. */
  accounts: Array<{ id: string; name: string; currency: string; amount: number | null }>;
  /** QuickBooks has none of these yet. */
  newCategories: string[];
  home: string | null;
}

export interface QbReceiptSave {
  name?: string;
  date?: string;
  currency?: string | null;
  total?: number;
  tax?: number | null;
  tip?: number | null;
  bookedAmount?: number;
  transactionId?: number | null;
  payAccountQboId?: string | null;
  lines?: Array<{ id?: number; name: string; amount: number; category: string }>;
  remember?: boolean;
  seen?: number[];
}

export interface QbProduct {
  id: number;
  name: string;
  category: string | null;
  usual: string | null;
  lines: number;
  total: number;
  last: string | null;
  past: number;
  merged: Array<{ id: number; name: string }>;
}

const base = (companyId: number) => `/api/companies/${companyId}/quickbooks-books`;

const filesForm = (files: readonly File[]) => {
  const form = new FormData();
  for (const f of files) form.append('files', f, f.name);
  return form;
};

export const fetchQbLive = (companyId: number, id: number) =>
  http<QbLive>({
    url: `${base(companyId)}/transactions/${id}/live`,
    errorMessage: 'The attachments could not be loaded',
  });

export const attachQbFiles = (companyId: number, id: number, files: readonly File[]) =>
  http<QbLive>({
    method: 'POST',
    url: `${base(companyId)}/transactions/${id}/attachments`,
    data: filesForm(files),
    errorMessage: 'QuickBooks did not take the file',
  });

export const fetchQbFiles = (companyId: number, of: QbFilesOf) =>
  http<QbNameFile[]>({
    url: `${base(companyId)}/transactions/files`,
    params:
      'transactionId' in of
        ? { transactionId: of.transactionId }
        : { nameId: of.nameId, ...(of.subNameId ? { subNameId: of.subNameId } : {}) },
    errorMessage: 'The attachments could not be loaded',
  });

/** Off the transaction, here and in QuickBooks. */
export const removeQbFile = (companyId: number, transactionId: number, key: string) =>
  http<void>({
    method: 'DELETE',
    url: `${base(companyId)}/transactions/${transactionId}/attachments/${key}`,
    errorMessage: 'The file could not be removed',
  });

/** The bytes: ours from Cloudflare, else QuickBooks' own. */
export const fetchQbFile = (
  companyId: number,
  file: Pick<QbFile, 'uploadId' | 'attachableId'>,
  transactionId?: number,
) =>
  httpBlob({
    url: file.uploadId
      ? `${base(companyId)}/uploads/${file.uploadId}/file`
      : `${base(companyId)}/transactions/${transactionId}/attachments/${file.attachableId}`,
    errorMessage: 'The file could not be loaded',
  });

export const fetchQbReceipts = (companyId: number) =>
  http<{ review: number; fallback: { id: string; name: string } | null; rows: QbReceipt[] }>({
    url: `${base(companyId)}/receipts`,
    errorMessage: 'Failed to load the receipts',
  });

export const fetchQbReceipt = (companyId: number, id: number) =>
  http<QbReceiptDetail>({
    url: `${base(companyId)}/receipts/${id}`,
    errorMessage: 'Failed to load the receipt',
  });

export const addQbReceipts = (companyId: number, files: readonly File[]) =>
  http<{ added: number; refused: string[] }>({
    method: 'POST',
    url: `${base(companyId)}/receipts`,
    data: filesForm(files),
    errorMessage: 'The receipts could not be added',
  });

export const sendToQbReceipts = (companyId: number, source: ChannelFileSource) =>
  http<{ added: number }>({
    method: 'POST',
    url: `${base(companyId)}/receipts/from-source`,
    data: { source: JSON.stringify(source) },
    errorMessage: 'It could not be sent to receipts',
  });

export const postQbReceipt = (companyId: number, id: number, data: QbReceiptSave) =>
  http<QbReceiptDetail>({
    method: 'POST',
    url: `${base(companyId)}/receipts/${id}/post`,
    data,
    errorMessage: 'QuickBooks did not take the receipt',
  });

export const actOnQbReceipt = (companyId: number, id: number, action: 'retry' | 'dismiss') =>
  http<void>({
    method: 'POST',
    url: `${base(companyId)}/receipts/${id}/${action}`,
    errorMessage: 'It could not be done',
  });

export const fetchQbReceiptAccounts = (companyId: number) =>
  http<Array<{ id: string; name: string }>>({
    url: `${base(companyId)}/receipts/accounts`,
    errorMessage: 'Failed to load the accounts',
  });

export const setQbReceiptAccount = (companyId: number, accountQboId: string | null) =>
  http<void>({
    method: 'PUT',
    url: `${base(companyId)}/receipts/settings`,
    data: { accountQboId },
    errorMessage: 'The account could not be saved',
  });

export const fetchQbProducts = (companyId: number) =>
  http<QbProduct[]>({
    url: `${base(companyId)}/products`,
    errorMessage: 'Failed to load the products',
  });

export const editQbProduct = (
  companyId: number,
  id: number,
  data: { category?: string; name?: string; past?: boolean },
) =>
  http<{ following: number }>({
    method: 'PUT',
    url: `${base(companyId)}/products/${id}`,
    data,
    errorMessage: 'The product could not be saved',
  });

export const mergeQbProducts = (companyId: number, fromId: number, intoId: number) =>
  http<void>({
    method: 'POST',
    url: `${base(companyId)}/products/merge`,
    data: { fromId, intoId },
    errorMessage: 'The products could not be merged',
  });

export const removeQbProductRule = (companyId: number, id: number) =>
  http<void>({
    method: 'DELETE',
    url: `${base(companyId)}/products/${id}/rule`,
    errorMessage: 'It could not be removed',
  });
