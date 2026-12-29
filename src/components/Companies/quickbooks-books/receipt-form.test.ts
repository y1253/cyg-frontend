import { describe, expect, it } from 'vitest';
import type { QbReceiptDetail } from '@/api/quickbooksReceipts';
import { bookedCents, formOf, formProblem, missing, saveOf } from './receipt-form';

const receipt = {
  id: 1, vendor: 'Walmart', name: null, date: '2026-12-10', currency: 'USD',
  total: 100, tax: 10, tip: null, transactionId: null, payAccountQboId: '7',
  lines: [{ id: 3, name: 'Ribs', amount: 90, category: 'Food', from: 'AI' }],
  candidates: [{ id: 5 }],
  accounts: [
    { id: '7', name: 'Owners Loan Card', currency: 'CAD', amount: 140 },
    { id: '8', name: 'US card', currency: 'USD', amount: 100 },
  ],
} as unknown as QbReceiptDetail;

describe('receipt form', () => {
  it('books a new expense at the day’s rate, in the account’s currency', () => {
    const f = formOf(receipt);
    expect(bookedCents(f, receipt)).toBe(14000);
    expect(bookedCents({ ...f, total: '50' }, receipt)).toBe(7000);
    expect(bookedCents({ ...f, payAccountQboId: '8' }, receipt)).toBe(10000);
    expect(bookedCents({ ...f, booked: '141.20' }, receipt)).toBe(14120);
  });
  it('asks for the amount when the rate of another day is not known', () => {
    const f = { ...formOf(receipt), date: '2026-12-01' };
    expect(bookedCents(f, receipt)).toBe(0);
    expect(formProblem(f, receipt)).toMatch(/amount/);
  });
  it('knows what the lines miss, and what is not filled in', () => {
    const f = formOf(receipt);
    expect(missing(f)).toBe(0);
    expect(missing({ ...f, total: '105' })).toBe(500);
    expect(formProblem(f, receipt)).toBeNull();
    expect(formProblem({ ...f, payAccountQboId: null }, receipt)).toMatch(/account/);
    expect(formProblem({ ...f, payAccountQboId: null, transactionId: 5 }, receipt)).toBeNull();
    expect(formProblem({ ...f, lines: [] }, receipt)).toMatch(/line/);
  });
  it('sends the account only for a new expense, and what was shown', () => {
    const f = formOf(receipt);
    expect(saveOf(f, receipt, true)).toMatchObject({
      transactionId: null, payAccountQboId: '7', bookedAmount: 140, seen: [5], remember: true,
    });
    expect(saveOf({ ...f, transactionId: 5 }, receipt, true)).not.toHaveProperty('bookedAmount');
  });
});
