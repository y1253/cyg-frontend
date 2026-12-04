import { describe, expect, it } from 'vitest';
import type { FullName, FullSubName, PayeesPage, PayeeRow } from '@/api/customerNames';
import { mergePayeesPages } from './payees-pages';

const name = (n: string) => ({ name: n, category: 'Sales' }) as unknown as FullName;
const sub = (id: number, n: string) =>
  ({ id, name: n, parent: 'Walmart', category: 'Office' }) as unknown as FullSubName;
const row = (key: string, entries: PayeeRow['entries']): PayeeRow => ({
  key,
  displayName: key,
  type: 'Vendor',
  qboId: key,
  empty: !entries.length,
  mix: false,
  entries,
  categories: [],
  rows: 1,
  total: 1,
});
const head: NonNullable<PayeesPage['head']> = {
  connected: true,
  reason: null,
  counts: { ALL: 2 },
  groups: [],
  tax: { agencies: [], groups: [] },
  columns: [],
  nameAnswers: [],
};

describe('mergePayeesPages (step8)', () => {
  it('null until page 0 is in', () => {
    expect(mergePayeesPages([])).toBeNull();
  });

  it('rows in order, each once, and the editor data from their entries', () => {
    const p0: PayeesPage = {
      rows: [
        row('q:1', [{ kind: 'name', name: name('Acme') }]),
        row('q:2', [{ kind: 'sub', sub: sub(7, 'Walmart - Office') }]),
      ],
      nextOffset: 2,
      total: 3,
      subDescriptions: { 7: [] },
      subContains: {},
      head,
    };
    const p1: PayeesPage = {
      rows: [row('q:2', []), row('n:Bell', [{ kind: 'name', name: name('Bell') }])],
      nextOffset: null,
      total: 3,
      subDescriptions: {},
      subContains: {},
    };
    const m = mergePayeesPages([p0, p1])!;
    expect(m.rows.map((r) => r.key)).toEqual(['q:1', 'q:2', 'n:Bell']);
    expect(m.data.names.names.map((n) => n.name)).toEqual(['Acme', 'Bell']);
    expect(m.data.subNames.map((s) => s.id)).toEqual([7]);
    expect(m.connected).toBe(true);
  });
});
