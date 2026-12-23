import type { BankAccount, BankAccountSetup, QboAccountType, QboBankAccounts } from '@/api/bankFeeds';

/** What the picker holds: automatic, a new account, or a QuickBooks account id. */
export const AUTO = 'auto';
export const CREATE = 'create';

export interface QboPick {
  value: string;
  /** The new account's name (CREATE). */
  name: string;
  /** Request #48: move what was already sent elsewhere to this account. */
  moveSent?: boolean;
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

/**
 * Request #48: how many of the account's transactions already sent are in ANOTHER QuickBooks
 * account than the one picked (`sent` = QuickBooks account id → how many). Automatic = none to move.
 */
export function sentElsewhere(sent: Record<string, number> | undefined, pick: QboPick): number {
  if (!sent || pick.value === AUTO) return 0;
  return Object.entries(sent).reduce((n, [id, c]) => (id === pick.value ? n : n + c), 0);
}

/** The part of the save that is about QuickBooks — nothing when the pick did not change. */
export function setupOf(
  a: BankAccount,
  pick: QboPick,
  elsewhere = 0,
): Pick<BankAccountSetup, 'qboAccountId' | 'qboCreate' | 'moveSent'> {
  const move = pick.moveSent && elsewhere > 0 ? { moveSent: true } : {};
  if (pick.value === CREATE) return { qboCreate: { name: pick.name.trim(), type: qboTypeFor(a.kind) }, ...move };
  const id = pick.value === AUTO ? null : pick.value;
  return { ...(id === (a.qboAccountId ?? null) ? {} : { qboAccountId: id }), ...move };
}
