import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { usd, type CustomerSubscriptionRow } from '@/api/customerBilling';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSetCustomerLimit } from '@/hooks/billing/useSetCustomerLimit';
import { num } from './billing-format';
import { CostChip } from './CostChip';
import { amountOf, wholeOf } from './limit-input';
import { UsageChip } from './UsageChip';

interface LimitEditorProps {
  row: CustomerSubscriptionRow;
  /** The plan's own limit, transactions or USD like the row's. */
  planLimit: number | null;
}

/**
 * This month's usage and the customer's own limit (blank = the plan's) — transactions, or
 * dollars while paid customers are limited by cost.
 */
export function LimitEditor({ row, planLimit }: LimitEditorProps) {
  const { month } = row;
  const byCost = month.limitBy === 'COST';
  const own = byCost ? row.costLimitUsd : row.transactionLimit;
  const save = useSetCustomerLimit(row.customer.id);
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const text = draft ?? (own !== null ? String(own) : '');
  const blank = text.trim() === '';
  const value = blank ? null : byCost ? amountOf(text, 0.01, 100_000) : wholeOf(text, 1, 10_000_000);
  const invalid = !blank && value === null;
  const dirty = !invalid && value !== own;

  const submit = (next: number | null) => {
    setSaved(false);
    save.mutate(byCost ? { costLimitUsd: next } : { transactionLimit: next }, {
      onSuccess: () => {
        setDraft(null);
        setSaved(true);
      },
    });
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">This month</span>
        {byCost ? <CostChip {...month.cost} /> : <UsageChip used={month.used} limit={month.limit} />}
        <span className="text-muted-foreground text-xs">{byCost ? 'AI, texts and calls (USD, Toronto month)' : 'new transactions (Toronto month)'}</span>
      </div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={e => {
          e.preventDefault();
          if (dirty) submit(value);
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="customer-limit">{byCost ? 'Monthly cost limit (USD)' : 'Monthly transaction limit'}</Label>
          <Input
            id="customer-limit"
            inputMode={byCost ? 'decimal' : 'numeric'}
            value={text}
            onChange={e => {
              setDraft(e.target.value);
              setSaved(false);
            }}
            placeholder={planLimit !== null ? `Plan default (${byCost ? usd(planLimit) : num(planLimit)})` : 'Plan default'}
            className="w-56 tabular-nums"
          />
        </div>
        <Button type="submit" disabled={!dirty || save.isPending} className="gap-2">
          {save.isPending && <Loader2 size={14} className="animate-spin" />}
          Save
        </Button>
        {own !== null && (
          <Button type="button" variant="outline" disabled={save.isPending} onClick={() => submit(null)}>
            Use plan default
          </Button>
        )}
        {saved && !dirty && (
          <span className="flex items-center gap-1 pb-2 text-sm text-emerald-700">
            <Check size={14} /> Saved
          </span>
        )}
      </form>
      {invalid && (
        <p className="text-destructive text-xs">
          {byCost ? 'An amount from $0.01 to $100,000' : 'A whole number from 1 to 10,000,000'} — or blank for the plan default.
        </p>
      )}
      {save.error && <p className="text-destructive text-xs">{save.error.message}</p>}
    </div>
  );
}
