import type { QbReceiptDetail, QbReceiptSave } from '@/api/quickbooksReceipts';

export const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString();

export const cents = (v: string | number | null | undefined) => Math.round((Number(v) || 0) * 100);

export interface FormLine {
  key: number;
  id?: number;
  name: string;
  amount: string;
  category: string | null;
}

export interface ReceiptForm {
  name: string;
  date: string;
  currency: string;
  total: string;
  tax: string;
  tip: string;
  /** A bank transaction's id, or null = a new expense. */
  transactionId: number | null;
  payAccountQboId: string | null;
  /** Typed for the paying account; '' = worked out. */
  booked: string;
  lines: FormLine[];
}

const text = (n: number | null) => (n === null ? '' : n.toFixed(2));

export const formOf = (r: QbReceiptDetail): ReceiptForm => ({
  name: r.name ?? r.vendor ?? '',
  date: r.date ?? '',
  currency: r.currency ?? '',
  total: text(r.total),
  tax: text(r.tax),
  tip: text(r.tip),
  transactionId: r.transactionId,
  payAccountQboId: r.payAccountQboId,
  booked: '',
  lines: r.lines.map((l) => ({
    key: l.id,
    id: l.id,
    name: l.name,
    amount: l.amount.toFixed(2),
    category: l.category,
  })),
});

/** What a new expense is entered for, in cents of its account's currency; 0 = not known. */
export function bookedCents(form: ReceiptForm, r: QbReceiptDetail): number {
  if (form.booked) return cents(form.booked);
  const account = r.accounts.find((a) => a.id === form.payAccountQboId);
  if (!account) return 0;
  const total = cents(form.total);
  if (!form.currency || form.currency === account.currency) return total;
  // The day's rate, as the server used it on the total it read.
  if (!account.amount || !r.total || form.currency !== r.currency || form.date !== r.date) return 0;
  return Math.round((account.amount / r.total) * total);
}

/** What its products, tax and tip miss of its total (cents). */
export const missing = (form: ReceiptForm): number =>
  cents(form.total) -
  form.lines.reduce((n, l) => n + cents(l.amount), 0) -
  cents(form.tax) -
  cents(form.tip);

/** Why it cannot be saved yet; null = it can. */
export function formProblem(form: ReceiptForm, r: QbReceiptDetail): string | null {
  if (cents(form.total) <= 0) return 'Type the total.';
  if (!form.lines.length) return 'Add at least one line.';
  if (form.lines.some((l) => !l.name.trim() || cents(l.amount) <= 0))
    return 'Every line needs a name and an amount.';
  if (form.lines.some((l) => !l.category)) return 'Every line needs a category.';
  if (form.transactionId) return null;
  if (!form.payAccountQboId) return 'Pick the account it was paid from.';
  if (!form.date) return 'Pick the date.';
  if (bookedCents(form, r) <= 0) return 'Type the amount in the account’s currency.';
  return null;
}

export function saveOf(form: ReceiptForm, r: QbReceiptDetail, remember: boolean): QbReceiptSave {
  return {
    name: form.name.trim(),
    ...(form.date ? { date: form.date } : {}),
    currency: form.currency || null,
    total: cents(form.total) / 100,
    tax: form.tax ? cents(form.tax) / 100 : null,
    tip: form.tip ? cents(form.tip) / 100 : null,
    transactionId: form.transactionId,
    ...(form.transactionId
      ? {}
      : { payAccountQboId: form.payAccountQboId, bookedAmount: bookedCents(form, r) / 100 }),
    lines: form.lines.map((l) => ({
      ...(l.id ? { id: l.id } : {}),
      name: l.name.trim(),
      amount: cents(l.amount) / 100,
      category: l.category!,
    })),
    remember,
    seen: r.candidates.map((c) => c.id),
  };
}
