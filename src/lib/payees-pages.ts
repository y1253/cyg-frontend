import type { NamesFull, PayeeRow, PayeesPage } from '@/api/customerNames';

/**
 * step8 (2026-12-03): the loaded pages of the QuickBooks-style Names list as its rows plus the
 * `NamesFull` the name editor reads (every name / sub-name the rows carry, the split rules,
 * columns and name defaults from page 0). Null until page 0 is in.
 */
export function mergePayeesPages(
  pages: ReadonlyArray<PayeesPage | null>,
): { rows: PayeeRow[]; data: NamesFull; connected: boolean; reason: string | null } | null {
  const head = pages[0]?.head;
  if (!head) return null;
  const rows: PayeeRow[] = [];
  const seen = new Set<string>();
  const data: NamesFull = {
    names: { names: [], groups: head.groups, subDescriptions: {}, subContains: {} },
    subNames: [],
    tax: head.tax,
    columns: head.columns,
    nameAnswers: head.nameAnswers,
  };
  for (const p of pages) {
    if (!p) continue;
    for (const r of p.rows) {
      // A rename between two page loads can shift a row onto the next page too.
      if (seen.has(r.key)) continue;
      seen.add(r.key);
      rows.push(r);
      for (const e of r.entries)
        if (e.kind === 'name') data.names.names.push(e.name);
        // The flat list serves no parent; the editor never needs it here.
        else data.subNames.push({ ...e.sub, parent: '' });
    }
    Object.assign(data.names.subDescriptions, p.subDescriptions);
    Object.assign(data.names.subContains, p.subContains);
  }
  return { rows, data, connected: head.connected, reason: head.reason };
}

export const PAYEE_TYPE_LABELS: Record<string, string> = {
  Customer: 'Customer',
  Vendor: 'Vendor',
  Employee: 'Employee',
};
