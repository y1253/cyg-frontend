import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSetCustomerTransactionLimit } from '@/hooks/billing/useSetCustomerTransactionLimit';
import { num } from './billing-format';
import { UsageChip } from './UsageChip';

interface LimitEditorProps {
  customerId: number;
  used: number;
  limit: number;
  own: number | null;
  planLimit: number | null;
}

/** This month's usage and the customer's own limit (blank = the plan's). */
export function LimitEditor({
  customerId,
  used,
  limit,
  own,
  planLimit,
}: LimitEditorProps) {
  const save = useSetCustomerTransactionLimit(customerId);
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const text = draft ?? (own !== null ? String(own) : '');
  const t = text.trim().replace(/,/g, '');
  const value = t === '' ? null : Number(t);
  const invalid = t !== '' && (!/^\d+$/.test(t) || value! < 1 || value! > 10_000_000);
  const dirty = !invalid && value !== own;

  const submit = (next: number | null) => {
    setSaved(false);
    save.mutate(next, {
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
        <UsageChip used={used} limit={limit} />
        <span className="text-muted-foreground text-xs">new transactions (Toronto month)</span>
      </div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={e => {
          e.preventDefault();
          if (dirty) submit(value);
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="customer-limit">Monthly transaction limit</Label>
          <Input
            id="customer-limit"
            inputMode="numeric"
            value={text}
            onChange={e => {
              setDraft(e.target.value);
              setSaved(false);
            }}
            placeholder={planLimit !== null ? `Plan default (${num(planLimit)})` : 'Plan default'}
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
      {invalid && <p className="text-destructive text-xs">A whole number from 1 to 10,000,000 — or blank for the plan default.</p>}
      {save.error && <p className="text-destructive text-xs">{save.error.message}</p>}
    </div>
  );
}
