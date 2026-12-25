import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { QbOptions, QbTransaction } from '@/api/quickbooksBooks';
import { useSplitQbTransaction } from '@/hooks/quickbooks-books/useSplitQbTransaction';
import { QbCategorySelect } from './QbCategorySelect';

interface Part {
  key: number;
  category: string | null;
  amount: string;
}

const inCents = (v: string) => Math.round((Number(v) || 0) * 100);

/** Several categories on one transaction; its QuickBooks name becomes "<name>-mix". */
export function QbSplitDialog({
  companyId,
  row,
  options,
  onClose,
}: {
  companyId: number;
  row: QbTransaction;
  options: QbOptions;
  onClose: () => void;
}) {
  const split = useSplitQbTransaction(companyId);
  const total = Math.round(Math.abs(row.amount) * 100);
  const [parts, setParts] = useState<Part[]>(() =>
    row.parts.length
      ? row.parts.map((p, i) => ({
          key: i,
          category: p.category,
          amount: Math.abs(p.amount).toFixed(2),
        }))
      : [
          { key: 0, category: row.category, amount: (total / 100).toFixed(2) },
          { key: 1, category: null, amount: '' },
        ],
  );
  const left = total - parts.reduce((s, p) => s + inCents(p.amount), 0);
  const set = (key: number, change: Partial<Part>) =>
    setParts((all) => all.map((p) => (p.key === key ? { ...p, ...change } : p)));
  const ready = left === 0 && parts.every((p) => p.category && inCents(p.amount) > 0);

  return (
    <Dialog open onOpenChange={(o) => !o && !split.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Split {(total / 100).toFixed(2)}</DialogTitle>
          <DialogDescription>
            Saved in QuickBooks at once, under the name with &ldquo;-mix&rdquo;. One part only puts
            it back to one category.
          </DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto">
          {parts.map((p) => (
            <div key={p.key} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <QbCategorySelect
                companyId={companyId}
                  categories={options.categories}
                  value={p.category}
                  onChange={(category) => set(p.key, { category })}
                />
              </div>
              <Input
                className="w-28 text-right tabular-nums"
                type="number"
                min="0.01"
                step="0.01"
                aria-label="Amount"
                value={p.amount}
                onChange={(e) => set(p.key, { amount: e.target.value })}
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label="Remove this part"
                disabled={parts.length === 1}
                onClick={() => setParts((all) => all.filter((x) => x.key !== p.key))}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between text-sm">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setParts((all) => [
                ...all,
                {
                  key: Math.max(...all.map((p) => p.key)) + 1,
                  category: null,
                  amount: left > 0 ? (left / 100).toFixed(2) : '',
                },
              ])
            }
          >
            <Plus className="size-4" /> Add a part
          </Button>
          <span className={left ? 'text-destructive' : 'text-muted-foreground'}>
            {left > 0
              ? `${(left / 100).toFixed(2)} left to place`
              : left < 0
                ? `${(-left / 100).toFixed(2)} too much`
                : 'Adds up'}
          </span>
        </div>
        {split.isError && (
          <p className="text-sm text-destructive">{(split.error as Error).message}</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={split.isPending}>
            Cancel
          </Button>
          <Button
            disabled={!ready || split.isPending}
            onClick={() =>
              split.mutate(
                {
                  id: row.id,
                  lines: parts.map((p) => ({
                    category: p.category!,
                    amount: inCents(p.amount) / 100,
                  })),
                },
                { onSuccess: onClose },
              )
            }
          >
            {split.isPending && <Loader2 className="size-4 animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
