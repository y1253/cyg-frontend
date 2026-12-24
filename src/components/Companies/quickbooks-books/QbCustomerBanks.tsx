import { useBankFeedsStatus } from '@/hooks/bank/useBankFeedsStatus';

/** The banks connected on cygfinance.com: the customer's own, no longer sent to QuickBooks. */
export function QbCustomerBanks({ companyId }: { companyId: number }) {
  const items = useBankFeedsStatus(companyId).data?.filter((i) => i.status !== 'REMOVED') ?? [];
  if (!items.length) return null;
  return (
    <div className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
      <p className="font-medium">On cygfinance.com (the customer&rsquo;s own)</p>
      <p>
        {items
          .map(
            (i) =>
              `${i.institutionName ?? 'Bank'}${
                i.accounts.length
                  ? ` (${i.accounts.map((a) => (a.mask ? `••${a.mask}` : a.name)).join(', ')})`
                  : ''
              }`,
          )
          .join(', ')}{' '}
        — these stay there and are not sent to QuickBooks. Connect the bank above to send its
        transactions.
      </p>
    </div>
  );
}
