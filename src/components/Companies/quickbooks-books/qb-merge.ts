import type { QbRule } from '@/api/quickbooksBooks';

export const QB_TYPE: Record<string, { label: string; one: string; style: string }> = {
  Vendor: { label: 'Supplier', one: 'a supplier', style: 'bg-amber-50 text-amber-800 ring-amber-200' },
  Customer: { label: 'Customer', one: 'a customer', style: 'bg-sky-50 text-sky-800 ring-sky-200' },
  Employee: { label: 'Employee', one: 'an employee', style: 'bg-violet-50 text-violet-800 ring-violet-200' },
};

type End = Pick<QbRule, 'key' | 'nameId' | 'type' | 'isMix' | 'leftover' | 'active' | 'currency'>;

/** What can be said at once while dragging; the server checks everything again. */
export function qbMergeRefusal(from: End, into: End): string | null {
  if (from.key === into.key) return 'Drop it on another name';
  if (!into.active) return 'That name is inactive in QuickBooks';
  if (from.type !== into.type) {
    const one = (t: string | null) => QB_TYPE[t ?? '']?.one ?? 'another type';
    return `This is ${one(from.type)}, that is ${one(into.type)} — QuickBooks cannot merge them`;
  }
  if (from.currency && into.currency && from.currency !== into.currency)
    return `This is in ${from.currency}, that is in ${into.currency} — QuickBooks cannot merge them`;
  if (into.leftover && from.nameId === into.nameId) return 'It is already one of its names';
  if (into.leftover && from.isMix) return 'This one is for transactions with several categories';
  if (into.isMix && !from.isMix) return 'That name is for transactions with several categories';
  return null;
}
