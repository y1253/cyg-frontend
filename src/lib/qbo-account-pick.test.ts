import { describe, expect, it } from 'vitest';
import type { BankAccount } from '@/api/bankFeeds';
import { AUTO, CREATE, initialPick, optionProblem, sentElsewhere, setupOf, type QboOption } from './qbo-account-pick';

const account = (id: number, kind: string, qboAccountId: string | null): BankAccount => ({
  id,
  name: `Account ${id}`,
  mask: null,
  kind,
  accountName: `Folder ${id}`,
  currency: 'CAD',
  currentBalance: 0,
  startDate: null,
  qboAccountId,
});
const option = (over: Partial<QboOption>): QboOption => ({
  id: '35',
  name: 'TD',
  acctNum: null,
  type: 'Bank',
  usedBy: null,
  ...over,
});

describe('qbo-account-pick', () => {
  const visa = account(1, 'CREDIT_CARD', '66');
  const chequing = account(2, 'BANK', null);
  const picks = { 1: initialPick(visa), 2: initialPick(chequing) };

  it('sends only what changed', () => {
    expect(setupOf(visa, picks[1])).toEqual({});
    expect(setupOf(visa, { value: AUTO, name: '' })).toEqual({ qboAccountId: null });
    expect(setupOf(chequing, { value: '35', name: '' })).toEqual({ qboAccountId: '35' });
    expect(setupOf(visa, { value: CREATE, name: ' New card ' })).toEqual({
      qboCreate: { name: 'New card', type: 'Credit Card' },
    });
  });

  it('moves what was sent elsewhere only when asked (request #48)', () => {
    const sent = { '66': 56, '33': 4 };
    expect(sentElsewhere(sent, { value: '33', name: '' })).toBe(56);
    expect(sentElsewhere(sent, { value: AUTO, name: '' })).toBe(0);
    expect(sentElsewhere(undefined, { value: '33', name: '' })).toBe(0);
    const on33 = account(4, 'CREDIT_CARD', '33');
    expect(setupOf(on33, { value: '33', name: '', moveSent: true }, 56)).toEqual({ moveSent: true });
    expect(setupOf(on33, { value: '33', name: '', moveSent: true }, 0)).toEqual({});
    expect(setupOf(on33, { value: '33', name: '' }, 56)).toEqual({});
  });

  it('says why an account cannot be picked', () => {
    expect(optionProblem(option({}), chequing, picks)).toBeNull();
    expect(optionProblem(option({}), visa, picks)).toBe('not a card');
    expect(optionProblem(option({ usedBy: { id: 9, name: 'BMO' } }), chequing, picks)).toBe('used by BMO');
    expect(optionProblem(option({}), chequing, { ...picks, 3: { value: '35', name: '' } })).toMatch(/another account/);
  });

  it('frees an account once its owner in the same dialog is moved off it', () => {
    const usedBySibling = option({ usedBy: { id: 3, name: 'Savings' } });
    expect(optionProblem(usedBySibling, chequing, { ...picks, 3: { value: AUTO, name: '' } })).toBeNull();
  });
});
