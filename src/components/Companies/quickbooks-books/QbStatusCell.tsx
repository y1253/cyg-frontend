import { AlertTriangle, CheckCircle2, Clock, Loader2, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { QbTransaction } from '@/api/quickbooksBooks';
import { useRetryQbTransaction } from '@/hooks/quickbooks-books/useRetryQbTransaction';

/** Whether QuickBooks has the transaction as it is shown, and why not. */
export function QbStatusCell({
  companyId,
  row,
  canEdit,
}: {
  companyId: number;
  row: QbTransaction;
  canEdit: boolean;
}) {
  const retry = useRetryQbTransaction(companyId);
  const problem = retry.isError ? (retry.error as Error).message : row.qbo.error;
  if (problem)
    return (
      <div className="flex max-w-56 flex-col items-start gap-1 text-xs whitespace-normal">
        <span className="inline-flex items-center gap-1 font-medium text-destructive">
          <AlertTriangle className="size-3.5 shrink-0" /> {row.qbo.id ? 'Not updated' : 'Not sent'}
        </span>
        <span className="line-clamp-3 break-words text-muted-foreground" title={problem}>
          {problem}
        </span>
        {canEdit && (
          <Button
            size="sm"
            variant="outline"
            disabled={retry.isPending}
            onClick={() => retry.mutate(row.id)}
          >
            {retry.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RotateCw className="size-3.5" />
            )}
            Try again
          </Button>
        )}
      </div>
    );
  if (!row.qbo.id)
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Clock className="size-3.5" /> Sending
      </span>
    );
  return (
    <span
      className="inline-flex items-center gap-1 text-xs text-[#2CA01C]"
      title={row.qbo.syncedAt ? `Read ${new Date(row.qbo.syncedAt).toLocaleString()}` : undefined}
    >
      <CheckCircle2 className="size-3.5" /> In QuickBooks
    </span>
  );
}
