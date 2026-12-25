import { ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { QbRule } from '@/api/quickbooksBooks';
import { useQbTransactions } from '@/hooks/quickbooks-books/useQbTransactions';
import { qboUrl } from './qbo-url';

const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The transactions a name's number counts, each with its own page in QuickBooks. */
export function QbNameTransactionsDialog({
  companyId,
  row,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  onClose: () => void;
}) {
  const txns = useQbTransactions(companyId, {
    under: { nameId: row.nameId, subNameId: row.subNameId },
  });
  const rows = txns.data?.pages.flatMap((p) => p.rows) ?? [];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="break-words">Transactions of {row.name}</DialogTitle>
          <DialogDescription>
            The links open the QuickBooks company you are signed in to: it must be this one.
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
              const url = qboUrl(t.type, t.qbo.id);
              return (
                <li key={t.id} className="flex items-start gap-3 px-3 py-2 text-sm">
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
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#2CA01C] hover:underline"
                      >
                        Open in QuickBooks <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      !t.qbo.id && (
                        <span className="text-xs text-muted-foreground">Not in QuickBooks yet</span>
                      )
                    )}
                  </div>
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
      </DialogContent>
    </Dialog>
  );
}
