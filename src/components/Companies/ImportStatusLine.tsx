import { Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { QuickBooksStatus } from '@/api/quickbooks';

/**
 * 2026-12-02: where the QuickBooks import (and the sync after it) stands — from
 * `QuickBooksAccount.importStatus`, so it shows after the popup was hidden or the page reloaded.
 * `onShow` reopens the popup (it joins a running import, or starts it again after a failure).
 */
export function ImportStatusLine({
  status,
  at,
  error,
  onShow,
}: {
  status: QuickBooksStatus['importStatus'];
  at: string | null;
  error: string | null;
  onShow?: () => void;
}) {
  if (!status) return null;
  const when = at ? new Date(at).toLocaleString() : null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted-foreground">QuickBooks import:</span>
      {status === 'PROCESSING' ? (
        <Badge variant="outline" className="gap-1">
          <Loader2 className="size-3 animate-spin" /> Processing
        </Badge>
      ) : status === 'COMPLETE' ? (
        <Badge className="bg-[#2CA01C] text-white hover:bg-[#2CA01C]">Complete</Badge>
      ) : (
        <Badge variant="destructive">Failed</Badge>
      )}
      {when && (
        <span className="text-muted-foreground">
          {status === 'PROCESSING' ? 'since' : ''} {when}
        </span>
      )}
      {onShow && (
        <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={onShow}>
          {status === 'PROCESSING' ? 'Show progress' : 'Run it again'}
        </Button>
      )}
      {status === 'FAILED' && error && (
        <span className="w-full break-words text-destructive">{error}</span>
      )}
    </div>
  );
}
