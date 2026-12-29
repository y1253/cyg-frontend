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
