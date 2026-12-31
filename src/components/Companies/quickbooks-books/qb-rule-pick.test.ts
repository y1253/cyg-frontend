import { describe, expect, it } from 'vitest';
import type { QbOptions } from '@/api/quickbooksBooks';
import { KEEP_FIELD_STATE, mixEdits } from './qb-field-state';
import { mixText } from './qb-rule-columns';
import { pickListOf } from './qb-rule-pick';

const options = {
  classes: [{ id: '5', name: 'Project 26' }],
  locations: [],
  taxCodes: [{ id: '8', name: 'GST/QST' }],
  customFields: [{ id: '1', name: 'Job', values: ['A'] }],
} as unknown as QbOptions;
const row = { leftover: false, category: 'Office' };

describe('picking in a row (request #88)', () => {
  it('makes the edit of the column', () => {
    expect(pickListOf('class', options, row)!.edit('5')).toEqual({ classId: '5' });
    expect(pickListOf('class', options, row)!.edit(null)).toEqual({ classId: null });
    expect(pickListOf('cf:Job', options, row)!.edit('B')).toEqual({
      customFields: [{ id: '1', name: 'Job', value: 'B' }],
    });
  });
  it('a tax code cannot be taken off; no list, the customer and a leftover name are not picked', () => {
    expect(pickListOf('taxCode', options, row)!.none).toBe(false);
    expect(pickListOf('taxCode', options, row)!.edit(null)).toEqual({});
    expect(pickListOf('location', options, row)).toBeNull();
    expect(pickListOf('customer', options, row)).toBeNull();
    expect(pickListOf('class', options, { leftover: true, category: '' })).toBeNull();
  });
});

describe('a "-mix"', () => {
  it('sends only what was picked', () => {
    expect(mixEdits(KEEP_FIELD_STATE, options)).toEqual({});
    expect(mixEdits({ ...KEEP_FIELD_STATE, classId: null, custom: { 1: ' B ' } }, options)).toEqual({
      classId: null,
      customFields: [{ id: '1', name: 'Job', value: 'B' }],
    });
  });
  it('says Several only in the column that differs (request #86)', () => {
    expect(mixText({ value: 'Office', count: 2, others: 0, values: ['Office'] })).toEqual({ main: 'Office' });
    expect(mixText({ value: '', count: 1, others: 1, values: ['', 'Project 26'] })).toEqual({
      main: 'Several',
      title: 'none, Project 26',
    });
    expect(mixText(null)).toBeNull();
  });
});
