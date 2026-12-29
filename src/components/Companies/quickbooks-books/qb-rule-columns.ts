import type { QbFieldValue, QbNameFields, QbRule } from '@/api/quickbooksBooks';

/**
 * Request #60 (2026-12-28): the Rules tab's columns for what a name's transactions carry —
 * class, sales tax code, location, customer, then each custom field. Pure.
 */
export interface QbRuleColumn {
  key: string;
  label: string;
  pick: (f: QbNameFields) => QbFieldValue | null;
}

const BUILT_IN: QbRuleColumn[] = [
  { key: 'class', label: 'Class', pick: (f) => f.class },
  { key: 'taxCode', label: 'Sales tax code', pick: (f) => f.taxCode },
  { key: 'location', label: 'Location', pick: (f) => f.location },
  { key: 'customer', label: 'Customer', pick: (f) => f.customer },
];

/**
 * Every column the books use: a built-in one when a loaded row has a value (QuickBooks without
 * classes shows no Class column), every custom field the books have.
 */
export function ruleColumns(rows: readonly QbRule[], customNames: readonly string[]): QbRuleColumn[] {
  return [
    ...BUILT_IN.filter((c) => rows.some((r) => r.fields && c.pick(r.fields))),
    ...customNames.map((name) => ({
      key: `cf:${name}`,
      label: name,
      pick: (f: QbNameFields) => f.custom[name] ?? null,
    })),
  ];
}

/** "Montreal", or "Montreal +3 others". */
export function fieldText(v: QbFieldValue | null): { main: string; more: string | null } | null {
  if (!v) return null;
  return { main: v.value, more: v.others ? `+${v.others} other${v.others === 1 ? '' : 's'}` : null };
}

/**
 * Request #78: what a row shows — its OWN custom fields where it has them saved (one value of
 * each), else what its transactions carry. "+N others" stays while some are not changed yet.
 */
export function shownFields(row: Pick<QbRule, 'fields' | 'setFields'>): QbNameFields {
  const f = row.fields;
  const set = row.setFields;
  if (!set) return f;
  const own = (name: string | undefined, had: QbFieldValue | null): QbFieldValue | null => {
    if (!name) return had;
    if (!had) return { value: name, others: 0 };
    return had.value.toLowerCase() === name.toLowerCase()
      ? had
      : { value: name, others: Math.max(1, had.others) };
  };
  const custom = { ...f.custom };
  for (const c of set.custom) custom[c.name] = own(c.value, f.custom[c.name] ?? null)!;
  return {
    ...f,
    class: own(set.class?.name, f.class),
    taxCode: own(set.taxCode?.name, f.taxCode),
    location: own(set.location?.name, f.location),
    custom,
  };
}
