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
import { useConnectQuickBooks } from '@/hooks/quickbooks/useConnectQuickBooks';
import { useDisconnectQuickBooks } from '@/hooks/quickbooks/useDisconnectQuickBooks';
import { useQuickBooksStatus } from '@/hooks/quickbooks/useQuickBooksStatus';
import { useSetUpdateQuickBooks } from '@/hooks/quickbooks/useSetUpdateQuickBooks';
import { ImportStatusLine } from './ImportStatusLine';
import { QboImportDialog } from './QboImportDialog';
import { QboPullButton } from './QboPullButton';
import { QbBooksPanel } from './quickbooks-books/QbBooksPanel';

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
          <QbBooksPanel
            companyId={companyId}
            canConnect={canConnect}
            oldRunning={{ status: s.importStatus, error: s.importError }}
          />
        )}
        {/* The old way (through the customer's books), only for a company still on it. */}
        {s?.connected && !s.needsReconnect && !s.transferOn && s.updateQuickbooks && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-medium">Sent through cygfinance.com (the old way)</span>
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
        {s?.connected && !s.needsReconnect && canConnect && !s.transferOn && s.updateQuickbooks && (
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
