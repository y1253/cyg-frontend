import { useState } from 'react';
import { Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { QbReceiptDetail } from '@/api/quickbooksReceipts';
import { usePostQbReceipt } from '@/hooks/quickbooks-books/usePostQbReceipt';
import { useQbOptions } from '@/hooks/quickbooks-books/useQbOptions';
import { useQbReceiptAction } from '@/hooks/quickbooks-books/useQbReceiptAction';
import { QbCategorySelect } from './QbCategorySelect';
import { QbReceiptPicture } from './QbReceiptPicture';
import { QbReceiptTarget } from './QbReceiptTarget';
import {
  formOf,
  formProblem,
  missing,
  money,
  saveOf,
  type FormLine,
  type ReceiptForm,
} from './receipt-form';

const FROM: Record<string, string> = {
  MEMORY: 'Used by the firm for this product — check it',
  AI: 'The AI’s guess — check it',
  NAME: 'The store’s usual category — check it',
};

/** Request #70: a receipt that waits — corrected if needed, then saved in QuickBooks at once. */
export function QbReceiptReview({
  companyId,
  receipt: r,
  onDone,
}: {
  companyId: number;
  receipt: QbReceiptDetail;
  onDone: () => void;
}) {
  const [form, setForm] = useState<ReceiptForm>(() => formOf(r));
  const [remember, setRemember] = useState(true);
  const options = useQbOptions(companyId, true);
  const post = usePostQbReceipt(companyId, r.id);
  const act = useQbReceiptAction(companyId);
  const busy = post.isPending || act.isPending;
  const set = (change: Partial<ReceiptForm>) => setForm((f) => ({ ...f, ...change }));
  const setLine = (key: number, change: Partial<FormLine>) =>
    set({ lines: form.lines.map((l) => (l.key === key ? { ...l, ...change } : l)) });
  const problem = formProblem(form, r);
  const left = missing(form);
  const error = (post.error ?? act.error ?? options.error) as Error | null;
  const fromOf = new Map(r.lines.map((l) => [l.id, l]));

  const field = (label: string, key: 'date' | 'currency' | 'total' | 'tax' | 'tip', type: string) => (
    <div className="flex flex-col gap-1">
      <Label htmlFor={`receipt-${key}`} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={`receipt-${key}`}
        type={type}
        {...(type === 'number' ? { min: 0, step: '0.01' } : {})}
        {...(key === 'currency' ? { maxLength: 3, placeholder: 'Not printed' } : {})}
        value={form[key]}
        onChange={(e) =>
          set({ [key]: key === 'currency' ? e.target.value.toUpperCase() : e.target.value })
        }
      />
    </div>
  );

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <QbReceiptPicture companyId={companyId} file={r.file} />
      <div className="flex min-w-0 flex-col gap-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
            <Label htmlFor="receipt-name" className="text-xs text-muted-foreground">
              Name
            </Label>
            <Input
              id="receipt-name"
              list="receipt-names"
              maxLength={100}
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
            />
            <datalist id="receipt-names">
              {options.data?.names.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
          {field('Date', 'date', 'date')}
          {field('Currency', 'currency', 'text')}
          {field('Total', 'total', 'number')}
          {field('Tax', 'tax', 'number')}
          {field('Tip', 'tip', 'number')}
        </div>
        {r.cardLast4 && (
          <p className="text-xs text-muted-foreground">Paid with a card ending {r.cardLast4}.</p>
        )}

        <QbReceiptTarget receipt={r} form={form} onChange={set} />

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Products</p>
          {form.lines.map((l) => {
            const was = l.id ? fromOf.get(l.id) : undefined;
            const hint = was && was.category === l.category ? FROM[was.from ?? ''] : undefined;
            const isNew = !!l.category && r.newCategories.includes(l.category);
            return (
              <div key={l.key} className="flex flex-col gap-1 rounded-md border p-2">
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="Product"
                    className="min-w-0 flex-1"
                    maxLength={191}
                    value={l.name}
                    onChange={(e) => setLine(l.key, { name: e.target.value })}
                  />
                  <Input
                    aria-label="Amount before tax"
                    className="w-24 text-right tabular-nums"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={l.amount}
                    onChange={(e) => setLine(l.key, { amount: e.target.value })}
                  />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    title="Remove this line"
                    disabled={form.lines.length === 1}
                    onClick={() => set({ lines: form.lines.filter((x) => x.key !== l.key) })}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <QbCategorySelect
                  companyId={companyId}
                  categories={options.data?.categories ?? []}
                  value={l.category}
                  onChange={(category) => setLine(l.key, { category })}
                />
                {isNew && (
                  <span className="text-xs text-amber-700">
                    QuickBooks has no &ldquo;{l.category}&rdquo; yet: it will be created.
                  </span>
                )}
                {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
              </div>
            );
          })}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                set({
                  lines: [
                    ...form.lines,
                    {
                      key: Math.max(0, ...form.lines.map((l) => l.key)) + 1,
                      name: '',
                      amount: left > 0 ? (left / 100).toFixed(2) : '',
                      category: null,
                    },
                  ],
                })
              }
            >
              <Plus className="size-4" /> Add a line
            </Button>
            <span className={Math.abs(left) > 2 ? 'text-amber-700' : 'text-muted-foreground'}>
              {Math.abs(left) <= 2
                ? 'Products, tax and tip add up to the total.'
                : left > 0
                  ? `${money(left / 100)} of the total is not on a line — it gets its own.`
                  : `${money(-left / 100)} more than the total — every line is lowered to fit.`}
            </span>
          </div>
        </div>

        <Label className="flex items-start gap-2 text-sm font-normal">
          <Checkbox checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
          Always file these products like this for this company
        </Label>
        {(error || problem) && (
          <p className={error ? 'text-sm break-words text-destructive' : 'text-sm text-muted-foreground'}>
            {error?.message ?? problem}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={busy || !!problem}
            onClick={() =>
              post.mutate(saveOf(form, r, remember), {
                onSuccess: (saved) => saved.status !== 'REVIEW' && saved.status !== 'WAITING' && onDone(),
              })
            }
          >
            {post.isPending && <Loader2 className="size-4 animate-spin" />} Save in QuickBooks
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            title="Refresh the bank and look for its transaction again"
            onClick={() => act.mutate({ id: r.id, action: 'retry' }, { onSuccess: onDone })}
          >
            <RefreshCw className="size-4" /> Look again
          </Button>
          <Button
            variant="ghost"
            className="ml-auto text-muted-foreground"
            disabled={busy}
            onClick={() => act.mutate({ id: r.id, action: 'dismiss' }, { onSuccess: onDone })}
          >
            Dismiss
          </Button>
        </div>
      </div>
    </div>
  );
}
