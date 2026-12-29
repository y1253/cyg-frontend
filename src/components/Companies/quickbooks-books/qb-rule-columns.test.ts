import { describe, expect, it } from 'vitest';
import type { QbNameFields, QbRule } from '@/api/quickbooksBooks';
import { fieldText, ruleColumns } from './qb-rule-columns';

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
      [row(fields({ taxCode: { value: 'GST', others: 0 } })), row(fields())],
      ['Project'],
    );
    expect(cols.map((c) => c.label)).toEqual(['Sales tax code', 'Project']);
    expect(cols[1].pick(fields({ custom: { Project: { value: 'A', others: 2 } } }))).toEqual({
      value: 'A',
      others: 2,
    });
  });

  it('fieldText says how many differ', () => {
    expect(fieldText({ value: 'Montreal', others: 0 })).toEqual({ main: 'Montreal', more: null });
    expect(fieldText({ value: 'Montreal', others: 1 })?.more).toBe('+1 other');
    expect(fieldText(null)).toBeNull();
  });
});
