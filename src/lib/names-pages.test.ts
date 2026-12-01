import { describe, expect, it } from 'vitest';
import type { FullName, NamesPage } from '@/api/customerNames';
import { mergeNamesPages } from './names-pages';

const name = (n: string, extra: Partial<FullName> = {}): FullName => ({
  name: n,
  category: 'Office Expense',
  rows: 1,
  total: 1,
  agencyIds: [],
  agencyAlone: false,
  descriptions: [],
  followsContains: [],
  group: 'SUPPLIER',
  ruleKey: n.toLowerCase(),
  fields: [],
  ...extra,
});

const page = (names: FullName[], extra: Partial<NamesPage> = {}): NamesPage => ({
  names,
  nextOffset: null,
  total: names.length,
  subNames: [],
  subDescriptions: {},
  subContains: {},
  ...extra,
});

describe('mergeNamesPages', () => {
  const head: Partial<NamesPage> = {
    head: {
      groups: [{ key: 'SUPPLIER', label: 'Suppliers' }],
      unclarified: name('Unclarified name', { unclarified: true }),
    },
    staffHead: {
      tax: { agencies: [], groups: [] },
      columns: [],
      nameAnswers: [],
      count: 3,
      orphanRuleIds: [],
    },
  };

  it('is null until the first page is in', () => {
    expect(mergeNamesPages([])).toBeNull();
    expect(mergeNamesPages([page([name('A')])])).toBeNull();
  });

  it('puts Unclarified first, then every page, each name once', () => {
    const full = mergeNamesPages([
      page([name('Acme'), name('Bell')], { ...head, subDescriptions: { 1: [] } }),
      page([name('bell'), name('Costco')], { subContains: { 2: [] } }),
    ])!;
    expect(full.names.names.map((n) => n.name)).toEqual([
      'Unclarified name',
      'Acme',
      'Bell',
      'Costco',
    ]);
    expect(full.names.groups).toHaveLength(1);
    expect(Object.keys(full.names.subDescriptions)).toEqual(['1']);
    expect(Object.keys(full.names.subContains)).toEqual(['2']);
  });
});
