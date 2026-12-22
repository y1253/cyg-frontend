import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useQboPull } from '@/hooks/quickbooks/useQboPull';
import { useQuickBooksStatus } from '@/hooks/quickbooks/useQuickBooksStatus';
import { isSuperAdmin } from '@/lib/roles';

/**
 * step11 part 8 (2026-11-30): "Sync from QuickBooks" — every QuickBooks transaction into the
 * company's book (since the import's date, or all of them while the push is on), with
 * QuickBooks' payee and category. ADMIN only; shown while QuickBooks is connected.
 */
export function QboPullButton({ companyId }: { companyId: number }) {
  const { user } = useAuth();
  const admin = isSuperAdmin(user);
  const qbo = useQuickBooksStatus(companyId).data;
  const ready = admin && !!qbo?.connected && !qbo.needsReconnect;
  const { status, start } = useQboPull(companyId, ready);
  if (!ready) return null;
  const running = !!status?.running || start.isPending;
  const r = status?.result;

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Button
        size="sm"
        variant="outline"
        disabled={running}
        onClick={() => start.mutate()}
        className="self-start"
      >
        {running ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        Sync from QuickBooks
      </Button>
      <p className="text-xs break-words text-muted-foreground">
        {running
          ? (status?.note ?? 'Starting…')
          : start.isError
            ? (start.error as Error).message
            : status?.error
              ? `Last sync failed: ${status.error}`
              : r
                ? `Last sync: ${r.transactions} QuickBooks transactions — ${r.created} added, ${r.updated + r.linked} updated, ${r.deleted} removed` +
                  (r.grouped ? `, ${r.grouped} look-alike payee group(s)` : '') +
                  (r.errors.length ? ` · ${r.errors.length} problem(s)` : '') +
                  '.'
                : 'Brings every QuickBooks expense and deposit into the books, with QuickBooks’ payee and category.'}
      </p>
      {!running && !!r?.errors.length && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer">Problems</summary>
          <ul className="mt-1 list-disc pl-4">
            {r.errors.slice(0, 20).map((e, i) => (
              <li key={i} className="break-words">
                {e}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
