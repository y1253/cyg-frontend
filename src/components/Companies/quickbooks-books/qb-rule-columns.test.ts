import { describe, expect, it } from 'vitest';
import type { QbNameFields, QbRule } from '@/api/quickbooksBooks';
import { fieldText, ruleColumns, shownFields } from './qb-rule-columns';

const fields = (over: Partial<QbNameFields> = {}): QbNameFields => ({
  class: null,
  taxCode: null,
  location: null,
  customer: null,
  custom: {},
  ...over,
});
const row = (f: QbNameFields) => ({ fields: f }) as QbRule;

describe('ruleColumns (request #60)', () => {
  it('only the built-in columns some row uses, then every custom field', () => {
    const cols = ruleColumns(
      [row(fields({ taxCode: { value: 'GST', count: 1, others: 0 } })), row(fields())],
      ['Project'],
    );
    expect(cols.map((c) => c.label)).toEqual(['Sales tax code', 'Project']);
    expect(cols[1].pick(fields({ custom: { Project: { value: 'A', count: 3, others: 2 } } }))).toEqual({
      value: 'A',
      count: 3,
      others: 2,
    });
  });

  it('fieldText says how many differ', () => {
    expect(fieldText({ value: 'Montreal', count: 4, others: 0 })).toEqual({ main: 'Montreal', more: null });
    expect(fieldText({ value: 'Montreal', count: 4, others: 1 })?.more).toBe('+1 other');
    expect(fieldText(null)).toBeNull();
  });
});

describe('shownFields (request #78)', () => {
  it('shows the name\'s own value, and how many are not changed yet', () => {
    const f = fields({ class: { value: 'Project 26', count: 5, others: 2 } });
    const set = { class: { id: '5', name: 'Equipment' }, taxCode: null, location: null, custom: [] };
    expect(shownFields({ fields: f, setFields: set }).class).toEqual({ value: 'Equipment', count: 0, others: 5 });
    expect(shownFields({ fields: fields(), setFields: set }).class).toEqual({ value: 'Equipment', count: 0, others: 0 });
    expect(shownFields({ fields: f, setFields: null })).toBe(f);
  });

  it('never shows another value as the own one of a name that has none (request #82)', () => {
    const f = fields({
      class: { value: 'Request Receipt', count: 3, others: 0 },
      taxCode: { value: 'GST/QST', count: 16, others: 2 },
      custom: { Job: { value: 'X', count: 1, others: 1 } },
    });
    const set = { class: null, taxCode: { id: '9', name: 'GST/QST' }, location: null, custom: [] };
    const shown = shownFields({ fields: f, setFields: set });
    expect(fieldText(shown.class)).toEqual({ main: '—', more: '+3 others' });
    expect(fieldText(shown.taxCode)).toEqual({ main: 'GST/QST', more: '+2 others' });
    expect(fieldText(shown.custom.Job)).toEqual({ main: '—', more: '+2 others' });
    expect(shown.location).toBeNull();
    expect(shownFields({ fields: f, setFields: set, isMix: true })).toBe(f);
  });
});
