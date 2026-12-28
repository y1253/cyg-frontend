import { CreditCard } from 'lucide-react';
import { money } from '@/api/customerBilling';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBillingTransactions } from '@/hooks/billing/useBillingTransactions';
import { useCustomerPayments } from '@/hooks/billing/useCustomerPayments';
import { useCustomerSubscription } from '@/hooks/billing/useCustomerSubscription';
import { useSubscriptionPlan } from '@/hooks/billing/useSubscriptionPlan';
import { fmtAgo, fmtDateTime } from '@/components/Customers/customer-format';
import { AccessBadge } from './AccessBadge';
import { periodText, priceText } from './billing-format';
import { LimitEditor } from './LimitEditor';
import { PaymentsTable } from './PaymentsTable';
import { TransactionsTable } from './TransactionsTable';
import { TrialBlock } from './TrialBlock';

interface CustomerSubscriptionCardProps {
  customerId: number;
}

/**
 * Customer detail page: their subscription — status, renewal / free months, a failing card,
 * this month's transactions against their limit (editable), the free trial (restartable),
 * every subscription transaction, and any legacy per-Generate payments.
 */
export function CustomerSubscriptionCard({ customerId }: CustomerSubscriptionCardProps) {
  const sub = useCustomerSubscription(customerId);
  const plan = useSubscriptionPlan();
  const txs = useBillingTransactions({ customerId });
  const legacy = useCustomerPayments(customerId);
  const r = sub.data;
  const price = r ? priceText(r) : null;
  const legacyPayments = legacy.data?.payments ?? [];

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b py-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <CreditCard size={14} className="text-muted-foreground" />
            Subscription
            {r && <AccessBadge row={r} />}
          </CardTitle>
          <p className="text-muted-foreground text-xs">The monthly plan on cygfinance.com — what this customer can use right now.</p>
        </div>
        {price && (
          <div className="text-right">
            <p className="text-lg leading-tight font-semibold tabular-nums">{price}</p>
            <p className="text-muted-foreground text-xs">Stripe: {r?.status.toLowerCase().replace(/_/g, ' ')}</p>
          </div>
        )}
      </CardHeader>

      {sub.isLoading ? (
        <div className="p-4">
          <div className="bg-muted h-24 animate-pulse rounded-md" />
        </div>
      ) : sub.isError || !r ? (
        <p className="text-destructive p-6 text-center text-sm">Could not load the subscription.</p>
      ) : (
        <CardContent className="grid gap-5 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-4">
            <Fact label="Renewal / free until" value={periodText(r)} />
            <Fact label="Ever paid" value={r.everPaid ? 'Yes' : 'No'} />
            <Fact label="Trial started" value={r.trialStartedAt ? fmtDateTime(r.trialStartedAt) : 'Not yet'} />
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs">Stripe customer</p>
              {r.customer.stripeCustomerId ? (
                <a
                  href={`https://dashboard.stripe.com/customers/${r.customer.stripeCustomerId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate font-mono text-sm text-blue-600 hover:underline"
                >
                  {r.customer.stripeCustomerId}
                </a>
              ) : (
                <p className="text-sm">Not made yet</p>
              )}
            </div>
          </div>

          {r.failedSince && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <p className="font-medium">Payment failing since {fmtDateTime(r.failedSince)} ({fmtAgo(r.failedSince)})</p>
              {r.lastFailureMessage && <p>{r.lastFailureMessage}</p>}
            </div>
          )}

          <LimitEditor
            key={r.month.limitBy}
            row={r}
            planLimit={
              (r.month.limitBy === 'COST' ? plan.data?.monthlyCostUsd : plan.data?.monthlyTransactionLimit) ?? null
            }
          />

          {r.trial && <TrialBlock customerId={customerId} trial={r.trial} />}

          <div className="grid gap-2">
            <p className="text-sm font-medium">
              Transactions
              {txs.data && (
                <span className="text-muted-foreground font-normal">
                  {' '}
                  · {txs.data.transactions.length} · {money(txs.data.totals.succeededCents30d)} paid in the last 30 days
                </span>
              )}
            </p>
            <div className="overflow-hidden rounded-lg border">
              {txs.isLoading ? (
                <div className="bg-muted m-3 h-12 animate-pulse rounded-md" />
              ) : txs.isError ? (
                <p className="text-destructive p-4 text-center text-sm">Could not load transactions.</p>
              ) : (
                <TransactionsTable
                  transactions={txs.data?.transactions ?? []}
                  hideCustomer
                  emptyText="No subscription payments yet."
                />
              )}
            </div>
          </div>

          {legacyPayments.length > 0 && (
            <div className="grid gap-2">
              <p className="text-sm font-medium">
                Old pay-per-Generate payments
                <span className="text-muted-foreground font-normal">
                  {' '}
                  · {legacyPayments.length} · {money(legacy.data?.totalCents ?? 0, legacyPayments[0]?.currency)} total
                </span>
              </p>
              <div className="overflow-hidden rounded-lg border">
                <PaymentsTable payments={legacyPayments} hideCustomer />
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}
