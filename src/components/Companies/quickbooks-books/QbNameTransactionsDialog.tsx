import { useState } from 'react';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { QbOptions, QbRule, QbTransaction } from '@/api/quickbooksBooks';
import { useQbTransactions } from '@/hooks/quickbooks-books/useQbTransactions';
import { QbFileCount } from './QbFileCount';
import { QbSplitDialog } from './QbSplitDialog';
import { QbTransactionDetails } from './QbTransactionDetails';
import { QbTransactionDialog } from './QbTransactionDialog';

const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * The transactions a name's number counts. Request #62: a click shows everything QuickBooks has
 * on one, and management edits / splits it here (QuickBooks is written first).
 */
export function QbNameTransactionsDialog({
  companyId,
  row,
  options,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  /** Set = management, with QuickBooks readable: edits allowed. */
  options: QbOptions | null;
  onClose: () => void;
}) {
  const txns = useQbTransactions(companyId, {
    under: { nameId: row.nameId, subNameId: row.subNameId },
  });
  const rows = txns.data?.pages.flatMap((p) => p.rows) ?? [];
  const [shown, setShown] = useState<number | null>(null);
  const [open, setOpen] = useState<{ what: 'edit' | 'split'; id: number } | null>(null);
  // The row as last read, so an edit opened from it sees the answer of the one before.
  const opened: QbTransaction | undefined = open ? rows.find((t) => t.id === open.id) : undefined;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="break-words">Transactions of {row.name}</DialogTitle>
          <DialogDescription>
            Click one to see its fields{options ? ' and change them — saved in QuickBooks' : ''}.
            “Open in QuickBooks” opens the QuickBooks company you are signed in to: it must be
            this one.
          </DialogDescription>
        </DialogHeader>
        {txns.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : txns.isError ? (
          <p className="text-sm text-destructive">{(txns.error as Error).message}</p>
        ) : !rows.length ? (
          <p className="text-sm text-muted-foreground">Nothing is under this name.</p>
        ) : (
          <ul className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
            {rows.map((t) => {
              const isShown = shown === t.id;
              const Chevron = isShown ? ChevronDown : ChevronRight;
              return (
                <li key={t.id} className="text-sm">
                  <div className="flex items-start pr-3 hover:bg-muted/50">
                    <button
                      type="button"
                      aria-expanded={isShown}
                      className="flex min-w-0 flex-1 items-start gap-2 py-2 pr-2 pl-3 text-left"
                      onClick={() => setShown(isShown ? null : t.id)}
                    >
                      <Chevron className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="break-words">{t.description}</p>
                        <p className="text-xs break-words text-muted-foreground">
                          {t.date && new Date(`${t.date}T00:00:00`).toLocaleDateString()} ·{' '}
                          {t.parts.length ? 'Several categories' : t.category}
                          {t.account && ` · ${t.account}`}
                        </p>
                        {t.qbo.error && (
                          <p className="text-xs break-words text-destructive">{t.qbo.error}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <span className="tabular-nums">{money(t.amount)}</span>
                        {!t.qbo.id && (
                          <span className="text-xs text-muted-foreground">Not in QuickBooks yet</span>
                        )}
                      </div>
                    </button>
                    {/* As wide with no files, so the amounts stay in line. */}
                    <span className="flex w-10 shrink-0 justify-end py-2">
                      <QbFileCount
                        companyId={companyId}
                        count={t.files}
                        of={{ transactionId: t.id }}
                        title={t.description}
                        canEdit={!!options}
                      />
                    </span>
                  </div>
                  {isShown && (
                    <div className="px-3 pb-3">
                      <QbTransactionDetails
                        companyId={companyId}
                        row={t}
                        canEdit={!!options}
                        onEdit={() => setOpen({ what: 'edit', id: t.id })}
                        onSplit={() => setOpen({ what: 'split', id: t.id })}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {txns.hasNextPage && (
          <Button
            variant="outline"
            className="self-center"
            disabled={txns.isFetchingNextPage}
            onClick={() => void txns.fetchNextPage()}
          >
            {txns.isFetchingNextPage && <Loader2 className="size-4 animate-spin" />} Load more
          </Button>
        )}
        {open?.what === 'edit' && opened && options && (
          <QbTransactionDialog
            companyId={companyId}
            row={opened}
            options={options}
            onClose={() => setOpen(null)}
          />
        )}
        {open?.what === 'split' && opened && options && (
          <QbSplitDialog
            companyId={companyId}
            row={opened}
            options={options}
            onClose={() => setOpen(null)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
