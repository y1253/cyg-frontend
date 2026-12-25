import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { QbBooksStatus } from '@/api/quickbooksBooks';
import { useSyncQb } from '@/hooks/quickbooks-books/useSyncQb';

/** "Sync from QuickBooks", with what it is doing and what it brought. */
export function QbSyncButton({
  companyId,
  status,
}: {
  companyId: number;
  status: QbBooksStatus | undefined;
}) {
  const sync = useSyncQb(companyId);
  const run = status?.run;
  const running = !!run?.running || sync.isPending;
  const text = status?.job
    ? `${status.job.label}… ${status.job.done} of ${status.job.total}`
    : run?.running
      ? run.note
      : status?.checking
        ? 'Checking QuickBooks…'
        : sync.isError
          ? (sync.error as Error).message
          : run?.error
            ? run.error
            : run?.sync
              ? `${run.sync.created} new, ${run.sync.updated} changed, ${run.sync.removed} removed`
              : status?.lastPulledAt
                ? `Read ${new Date(status.lastPulledAt).toLocaleString()}`
                : '';
  const failed = !running && (sync.isError || !!run?.error);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={failed ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
        {text}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={running || !status?.on}
        onClick={() => sync.mutate(undefined)}
      >
        <RefreshCw className={running ? 'size-4 animate-spin' : 'size-4'} /> Sync from QuickBooks
      </Button>
    </div>
  );
}
