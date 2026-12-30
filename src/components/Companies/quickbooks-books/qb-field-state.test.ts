import { describe, expect, it } from 'vitest';
import type { QbOptions, QbRule } from '@/api/quickbooksBooks';
import { fieldEdits, fieldStateOf, fieldsChanged } from './qb-field-state';

const options = {
  categories: [],
  classes: [{ id: '5', name: 'Project 26' }],
  locations: [],
  customers: [],
  taxCodes: [{ id: '9', name: 'GST' }],
  customFields: [{ id: '1', name: 'Job', values: ['A'] }],
  names: [],
} as QbOptions;

const row = (over: Partial<QbRule>) =>
  ({
    fields: { class: null, taxCode: null, location: null, customer: null, custom: {} },
    setFields: null,
    ...over,
  }) as QbRule;

describe('qb-field-state (request #78)', () => {
  it('starts from the saved fields, else what most transactions carry', () => {
    expect(
      fieldStateOf(
        row({
          fields: {
            class: { value: 'Project 26', count: 1, others: 1 },
            taxCode: { value: 'GST', count: 1, others: 0 },
            location: null,
            customer: null,
            custom: { Job: { value: 'A', count: 1, others: 0 } },
          },
        }),
        options,
      ),
    ).toEqual({ classId: '5', locationId: null, taxCodeId: '9', custom: { '1': 'A' } });
  });

  it('sends every list the books have, never takes a tax code off', () => {
    const state = { classId: null, locationId: null, taxCodeId: null, custom: { '1': ' B ' } };
    expect(fieldEdits(state, options)).toEqual({
      classId: null,
      customFields: [{ id: '1', name: 'Job', value: 'B' }],
    });
    expect(fieldsChanged(state, { ...state, custom: { '1': 'B' } })).toBe(false);
    expect(fieldsChanged(state, { ...state, classId: '5' })).toBe(true);
  });
});
