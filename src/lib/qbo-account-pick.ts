import type { BankAccount, BankAccountSetup, QboAccountType, QboBankAccounts } from '@/api/bankFeeds';

/** What the picker holds: automatic, a new account, or a QuickBooks account id. */
export const AUTO = 'auto';
export const CREATE = 'create';

export interface QboPick {
  value: string;
  /** The new account's name (CREATE). */
  name: string;
}

export type QboOption = QboBankAccounts['accounts'][number];

/** The QuickBooks type a bank's transactions need: a card's can't go to a bank account. */
export const qboTypeFor = (kind: string): QboAccountType =>
  kind === 'CREDIT_CARD' ? 'Credit Card' : 'Bank';

export const initialPick = (a: BankAccount): QboPick => ({
  value: a.qboAccountId ?? AUTO,
  name: a.accountName,
});

/** Why an account can't be picked for this bank account, or null. */
export function optionProblem(o: QboOption, a: BankAccount, picks: Record<number, QboPick>): string | null {
  const type = qboTypeFor(a.kind);
  if (o.type !== type) return type === 'Credit Card' ? 'not a card' : 'not a bank account';
  // One of this dialog's own accounts: what it is picked for NOW counts, not what is saved.
  if (Object.entries(picks).some(([id, p]) => Number(id) !== a.id && p.value === o.id))
    return 'picked for another account';
  if (o.usedBy && o.usedBy.id !== a.id && !(o.usedBy.id in picks)) return `used by ${o.usedBy.name}`;
  return null;
}

/** The part of the save that is about QuickBooks — nothing when the pick did not change. */
export function setupOf(a: BankAccount, pick: QboPick): Pick<BankAccountSetup, 'qboAccountId' | 'qboCreate'> {
  if (pick.value === CREATE) return { qboCreate: { name: pick.name.trim(), type: qboTypeFor(a.kind) } };
  const id = pick.value === AUTO ? null : pick.value;
  return id === (a.qboAccountId ?? null) ? {} : { qboAccountId: id };
}
