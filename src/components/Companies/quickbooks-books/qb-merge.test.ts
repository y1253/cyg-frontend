import { describe, expect, it } from 'vitest';
import { qbMergeRefusal } from './qb-merge';

const row = (key: string, over = {}) => ({
  key,
  nameId: key.charCodeAt(0),
  type: 'Vendor',
  isMix: false,
  leftover: false,
  active: true,
  currency: 'CAD' as string | null,
  ...over,
});

describe('qbMergeRefusal', () => {
  it('takes two names of one type', () => {
    expect(qbMergeRefusal(row('a'), row('b'))).toBeNull();
    expect(qbMergeRefusal(row('a', { leftover: true }), row('b'))).toBeNull();
    expect(qbMergeRefusal(row('a', { isMix: true }), row('b', { isMix: true }))).toBeNull();
    expect(qbMergeRefusal(row('a'), row('b', { leftover: true }))).toBeNull();
  });
  it('takes transactions out of an inactive name, never into one', () => {
    expect(qbMergeRefusal(row('a', { active: false }), row('b'))).toBeNull();
    expect(qbMergeRefusal(row('a'), row('b', { active: false }))).toContain('inactive');
  });
  it('refuses another currency, and leaves one not known to the server', () => {
    expect(qbMergeRefusal(row('a'), row('b', { currency: 'USD' }))).toContain('in CAD, that is in USD');
    expect(qbMergeRefusal(row('a'), row('b', { currency: null }))).toBeNull();
  });
  it('refuses itself, another type, its own old name and a mix', () => {
    expect(qbMergeRefusal(row('a'), row('a'))).toBeTruthy();
    expect(qbMergeRefusal(row('a'), row('b', { type: 'Customer' }))).toContain('a supplier');
    expect(qbMergeRefusal(row('a'), row('b', { leftover: true, nameId: 97 }))).toBeTruthy();
    expect(qbMergeRefusal(row('a', { isMix: true }), row('b', { leftover: true }))).toBeTruthy();
    expect(qbMergeRefusal(row('a'), row('b', { isMix: true }))).toBeTruthy();
  });
});
