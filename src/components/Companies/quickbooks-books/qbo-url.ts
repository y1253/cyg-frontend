/** QuickBooks' own page of each type; one not listed gets no link. */
const PAGE: Record<string, string> = {
  Purchase: 'expense',
  Deposit: 'deposit',
  BillPayment: 'billpayment',
  Payment: 'recvpayment',
  Transfer: 'transfer',
  JournalEntry: 'journal',
  SalesReceipt: 'salesreceipt',
  RefundReceipt: 'refundreceipt',
};

export function qboUrl(type: string | null, id: string | null): string | null {
  const page = PAGE[type ?? ''];
  return page && id ? `https://qbo.intuit.com/app/${page}?txnId=${encodeURIComponent(id)}` : null;
}
