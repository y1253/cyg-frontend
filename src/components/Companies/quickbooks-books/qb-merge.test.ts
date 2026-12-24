import { describe, expect, it } from 'vitest';
import { qbMergeRefusal } from './qb-merge';

const row = (key: string, over = {}) => ({
  key,
  type: 'Vendor',
  isMix: false,
  leftover: false,
  ...over,
});

describe('qbMergeRefusal', () => {
  it('takes two names of one type', () => {
    expect(qbMergeRefusal(row('a'), row('b'))).toBeNull();
    expect(qbMergeRefusal(row('a', { leftover: true }), row('b'))).toBeNull();
    expect(qbMergeRefusal(row('a', { isMix: true }), row('b', { isMix: true }))).toBeNull();
  });
  it('refuses itself, another type, a leftover and a mix', () => {
    expect(qbMergeRefusal(row('a'), row('a'))).toBeTruthy();
    expect(qbMergeRefusal(row('a'), row('b', { type: 'Customer' }))).toContain('a supplier');
    expect(qbMergeRefusal(row('a'), row('b', { leftover: true }))).toBeTruthy();
    expect(qbMergeRefusal(row('a'), row('b', { isMix: true }))).toBeTruthy();
  });
});
