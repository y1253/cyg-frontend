import { useState } from 'react';
import { BookOpen, Loader2, RefreshCw, Unplug } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  useConnectQuickBooks,
  useDisconnectQuickBooks,
  useQuickBooksStatus,
  useSetUpdateQuickBooks,
} from '@/hooks/useQuickBooks';
import type { QuickBooksStatus } from '@/api/quickbooks';
import { QboImportDialog } from './QboImportDialog';
import { QboPullButton } from './QboPullButton';

/**
 * step2.md (2026-11-04): the company's QuickBooks Online file. An ADMIN connects it once
 * (Intuit sign-in, tokens encrypted on the server); the company's AI agents then read and
 * write the books through the API instead of signing in to QuickBooks in their browser.
 * Everyone else sees the status only.
 */
export function QuickBooksCard({
  companyId,
  canConnect,
}: {
  companyId: number;
  canConnect: boolean;
}) {
  const status = useQuickBooksStatus(companyId);
  const { connect, connecting, error } = useConnectQuickBooks(companyId);
  const disconnect = useDisconnectQuickBooks(companyId);
  const setUpdate = useSetUpdateQuickBooks(companyId);
  const [confirming, setConfirming] = useState(false);
  // step11.md (2026-11-25): turning the push on first imports QuickBooks' history as rules.
  const [importing, setImporting] = useState<null | { turnOn: boolean }>(null);
  const s = status.data;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex flex-col gap-0.5">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <BookOpen className="size-4 text-[#2CA01C]" /> QuickBooks Online
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Connected, the AI agent works the books through QuickBooks&rsquo; API — no browser
            sign-in, no texted code.
          </p>
        </div>
        {canConnect && s?.configured && (!s.connected || s.needsReconnect) && (
          <Button size="sm" onClick={() => void connect()} disabled={connecting}>
            {connecting && <Loader2 className="size-4 animate-spin" />}
            {s.needsReconnect ? 'Reconnect' : 'Connect QuickBooks'}
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        {status.isLoading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : status.isError ? (
          <p className="text-destructive">{(status.error as Error).message}</p>
        ) : !s?.configured ? (
          <p className="text-muted-foreground">
            QuickBooks is not set up on the server yet (QBO_CLIENT_ID / QBO_CLIENT_SECRET).
          </p>
        ) : !s.connected ? (
          <p className="text-muted-foreground">
            Not connected{canConnect ? '.' : ' — an admin can connect it.'}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {s.needsReconnect ? (
              <Badge variant="destructive">Reconnect needed</Badge>
            ) : (
              <Badge className="bg-[#2CA01C] text-white hover:bg-[#2CA01C]">Connected</Badge>
            )}
            <span className="font-medium">{s.companyName ?? `Company ${s.realmId}`}</span>
            {s.connectedAt && (
              <span className="text-xs text-muted-foreground">
                since {new Date(s.connectedAt).toLocaleDateString()}
              </span>
            )}
            {canConnect && (
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto text-muted-foreground"
                onClick={() => setConfirming(true)}
              >
                <Unplug className="size-4" /> Disconnect
              </Button>
            )}
          </div>
        )}
        {s?.connected && !s.needsReconnect && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-medium">Send bank transactions to QuickBooks</span>
              <span className="text-xs text-muted-foreground">
                {s.updateQuickbooks
                  ? `On since ${new Date(s.updateQuickbooks).toLocaleString()} — every new bank transaction is entered with its category, and category / name changes are updated there.`
                  : 'Off — bank transactions stay only in the books here.'}
              </span>
              <ImportStatusLine
                status={s.importStatus}
                at={s.importStatusAt}
                error={s.importError}
                onShow={
                  canConnect && s.importStatus !== 'COMPLETE'
                    ? () => setImporting({ turnOn: !s.updateQuickbooks })
                    : undefined
                }
              />
            </div>
            {canConnect ? (
              <div className="flex flex-wrap gap-2">
                {s.updateQuickbooks && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setImporting({ turnOn: false })}
                  >
                    <RefreshCw className="size-4" /> Re-run QuickBooks import
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={s.updateQuickbooks ? 'outline' : 'default'}
                  disabled={setUpdate.isPending}
                  onClick={() =>
                    s.updateQuickbooks
                      ? setUpdate.mutate(false)
                      : setImporting({ turnOn: true })
                  }
                >
                  {setUpdate.isPending && <Loader2 className="size-4 animate-spin" />}
                  {s.updateQuickbooks ? 'Turn off' : 'Turn on'}
                </Button>
              </div>
            ) : (
              <Badge variant="outline">{s.updateQuickbooks ? 'On' : 'Off'}</Badge>
            )}
          </div>
        )}
        {s?.connected && !s.needsReconnect && canConnect && (
          <QboPullButton companyId={companyId} />
        )}
        {setUpdate.isError && (
          <p className="text-xs text-destructive">{(setUpdate.error as Error).message}</p>
        )}
        {s?.needsReconnect && s.lastError && (
          <p className="text-xs break-words text-muted-foreground">{s.lastError}</p>
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
      </CardContent>

      {canConnect && (
        <QboImportDialog
          companyId={companyId}
          open={!!importing}
          turnOn={importing?.turnOn ?? false}
          onClose={() => setImporting(null)}
        />
      )}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect QuickBooks?</DialogTitle>
            <DialogDescription>
              The AI agent goes back to signing in to QuickBooks in its browser. Nothing in the
              books changes.
            </DialogDescription>
          </DialogHeader>
          {disconnect.isError && (
            <p className="text-sm text-destructive">{(disconnect.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={disconnect.isPending}
              onClick={() =>
                disconnect.mutate(undefined, { onSuccess: () => setConfirming(false) })
              }
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/**
 * 2026-12-02: where the QuickBooks import (and the sync after it) stands — from
 * `QuickBooksAccount.importStatus`, so it shows after the popup was hidden or the page reloaded.
 * `onShow` reopens the popup (it joins a running import, or starts it again after a failure).
 */
function ImportStatusLine({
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
