import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { QbReceiptDetail } from '@/api/quickbooksReceipts';
import { cn } from '@/lib/utils';
import { bookedCents, fmtDay, money, type ReceiptForm } from './receipt-form';

const WHY = { EXACT: 'Same amount', TIP: 'With a tip?', CONVERTED: 'Converted?' } as const;

/** Which bank transaction the receipt belongs to, or the account a new expense is put on. */
export function QbReceiptTarget({
  receipt: r,
  form,
  onChange,
}: {
  receipt: QbReceiptDetail;
  form: ReceiptForm;
  onChange: (change: Partial<ReceiptForm>) => void;
}) {
  const account = r.accounts.find((a) => a.id === form.payAccountQboId);
  const booked = bookedCents(form, r);
  const row = 'flex cursor-pointer items-start gap-2 px-3 py-2 text-sm hover:bg-muted/50';
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">In QuickBooks</legend>
      <div className="max-h-64 divide-y overflow-y-auto rounded-md border">
        {r.candidates.map((c) => (
          <label key={c.id} className={cn(row, c.taken && 'cursor-not-allowed opacity-60')}>
            <input
              type="radio"
              name="receipt-target"
              className="mt-1 accent-primary"
              disabled={c.taken}
              checked={form.transactionId === c.id}
              onChange={() => onChange({ transactionId: c.id })}
            />
            <span className="min-w-0 flex-1">
              <span className="block break-words">{c.name ?? c.description}</span>
              <span className="block text-xs break-words text-muted-foreground">
                {[c.date && fmtDay(c.date), c.account, c.name && c.description]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <span className="mt-0.5 flex flex-wrap gap-1">
                <Badge variant={c.why === 'EXACT' ? 'secondary' : 'outline'}>{WHY[c.why]}</Badge>
                {c.onCard && <Badge variant="secondary">The receipt&rsquo;s card</Badge>}
                {c.split && <Badge variant="outline">Split already — it is replaced</Badge>}
                {c.taken && <Badge variant="outline">Has a receipt</Badge>}
              </span>
            </span>
            <span className="shrink-0 tabular-nums">
              {money(c.amount)} {c.currency !== r.home && c.currency}
            </span>
          </label>
        ))}
        <label className={row}>
          <input
            type="radio"
            name="receipt-target"
            className="mt-1 accent-primary"
            checked={form.transactionId === null}
            onChange={() => onChange({ transactionId: null })}
          />
          <span>
            {r.candidates.length
              ? 'None of these — a new expense'
              : 'A new expense: no bank transaction was found'}
          </span>
        </label>
      </div>
      {form.transactionId === null && (
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={form.payAccountQboId}
              onValueChange={(v) => onChange({ payAccountQboId: v, booked: '' })}
            >
              <SelectTrigger className="min-w-0 flex-1" aria-label="Paid from">
                <SelectValue placeholder="Paid from…">
                  {account ? account.name : 'Paid from…'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {r.accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              aria-label="Amount on that account"
              className="w-28 text-right tabular-nums"
              type="number"
              min="0.01"
              step="0.01"
              value={form.booked || (booked ? (booked / 100).toFixed(2) : '')}
              onChange={(e) => onChange({ booked: e.target.value })}
            />
            <span className="text-xs text-muted-foreground">{account?.currency}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {account && form.currency && form.currency !== account.currency
              ? `Converted from ${form.currency} at the day’s rate. `
              : ''}
            When the bank brings this purchase later, the expense is moved to the bank&rsquo;s
            account instead of being entered twice.
          </span>
        </div>
      )}
    </fieldset>
  );
}
