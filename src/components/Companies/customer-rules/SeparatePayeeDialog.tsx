import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { PayeeRow, SeparateHistory } from '@/api/customerNames';
import { useSeparatePayee } from '@/hooks/customer-rules/useSeparatePayee';
import { cn } from '@/lib/utils';

const CHOICES: Array<{ value: SeparateHistory; title: string; text: string }> = [
  {
    value: 'ALL',
    title: 'Past and new transactions',
    text: 'Transactions already in QuickBooks move to the new names too. Only the name changes, not the amount, date or category.',
  },
  {
    value: 'NEW',
    title: 'Only new transactions',
    text: 'Transactions already in QuickBooks stay under the old name.',
  },
];

/**
 * Request #49: a QuickBooks name used for several categories ("BP Pharmacy") becomes one name
 * per category. Staff choose each time what happens to the transactions already there.
 */
export function SeparatePayeeDialog({
  companyId,
  row,
  onClose,
}: {
  companyId: number;
  row: PayeeRow | null;
  onClose: () => void;
}) {
  const [history, setHistory] = useState<SeparateHistory | null>(null);
  const separate = useSeparatePayee(companyId);
  const done = separate.data;
  const close = () => {
    if (separate.isPending) return;
    setHistory(null);
    separate.reset();
    onClose();
  };
  const names = (row?.entries ?? []).flatMap((e) =>
    e.kind === 'sub' ? [e.sub.name] : [],
  );
  return (
    <Dialog open={!!row} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Separate {row?.displayName} in QuickBooks</DialogTitle>
          <DialogDescription>
            {done
              ? `QuickBooks now has ${done.names.join(', ')}.`
              : 'Each category gets its own name in QuickBooks:'}
          </DialogDescription>
        </DialogHeader>
        {done ? (
          <div className="flex flex-col gap-1 text-sm">
            {done.moved > 0 && (
              <p>
                {done.moved} transaction{done.moved === 1 ? '' : 's'} will move
                over the next few minutes. If QuickBooks refuses one, the reason
                shows on that transaction in the Bank tab.
              </p>
            )}
            {done.locked > 0 && (
              <p>
                {done.locked} transaction{done.locked === 1 ? '' : 's'} can only
                be changed in QuickBooks and stayed under {row?.displayName}.
              </p>
            )}
            {!done.moved && !done.locked && (
              <p>New transactions go to these names.</p>
            )}
          </div>
        ) : (
          <>
            <ul className="list-disc pl-5 text-sm">
              {names.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            <div className="flex flex-col gap-2" role="group" aria-label="Which transactions">
              {CHOICES.map((c) => (
                <Button
                  key={c.value}
                  type="button"
                  variant="outline"
                  aria-pressed={history === c.value}
                  disabled={separate.isPending}
                  onClick={() => setHistory(c.value)}
                  className={cn(
                    'h-auto flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left',
                    history === c.value && 'border-teal-400 bg-teal-50',
                  )}
                >
                  <span className="font-medium">{c.title}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {c.text}
                  </span>
                </Button>
              ))}
            </div>
          </>
        )}
        {separate.error instanceof Error && (
          <p className="text-sm text-destructive">{separate.error.message}</p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={separate.isPending} onClick={close}>
            {done ? 'Close' : 'Cancel'}
          </Button>
          {!done && (
            <Button
              disabled={!history || separate.isPending}
              onClick={() =>
                row &&
                history &&
                separate.mutate({ qboId: row.qboId, history })
              }
            >
              {separate.isPending && <Loader2 className="size-4 animate-spin" />}
              {separate.isPending ? 'Separating…' : 'Separate'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
