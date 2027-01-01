import { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useQbStatus } from '@/hooks/quickbooks-books/useQbStatus';
import { useTurnOffQb } from '@/hooks/quickbooks-books/useTurnOffQb';
import { OwnerAlertSetting } from './OwnerAlertSetting';
import { QbReceiptAccount } from './QbReceiptAccount';
import { QbSyncButton } from './QbSyncButton';
import { QbTransferResultView } from './QbTransferResultView';
import { QbTurnOnDialog } from './QbTurnOnDialog';

/**
 * step9 (2026-12-24), on the QuickBooks card: the company's own QuickBooks books — turned on from a
 * date, then every edit here goes to QuickBooks at once. ADMIN turns them on and off.
 */
export function QbBooksPanel({
  companyId,
  canConnect,
  oldRunning,
}: {
  companyId: number;
  canConnect: boolean;
  /** The last run's end as kept on the account (survives a server restart). */
  oldRunning: { status: string | null; error: string | null };
}) {
  const { data: s } = useQbStatus(companyId);
  const turnOff = useTurnOffQb(companyId);
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const turningOn = s?.run?.kind === 'TURN_ON' ? s.run : null;
  const error =
    turningOn?.error ?? (!turningOn && !s?.on && oldRunning.status === 'FAILED' ? oldRunning.error : null);
  return (
    <div className="flex flex-col gap-2 rounded-md border px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-medium">QuickBooks books</span>
          <span className="text-xs text-muted-foreground">
            {s?.on
              ? `On — ${s.transactions} transactions${s.since ? ` since ${s.since}` : ''}. Every change here goes to QuickBooks at once; cygfinance.com is not connected to it.`
              : 'Off — bring this company’s QuickBooks in here, with its own rules and bank connections, apart from cygfinance.com.'}
          </span>
        </div>
        {canConnect ? (
          <div className="flex flex-wrap gap-2">
            {s?.on && (
              <Button
                size="sm"
                variant="ghost"
                disabled={!!s.run?.running}
                onClick={() => setStarting(true)}
              >
                <RefreshCw className="size-4" /> Run again
              </Button>
            )}
            <Button
              size="sm"
              variant={s?.on ? 'outline' : 'default'}
              disabled={!s || !!s.run?.running}
              onClick={() => (s?.on ? setStopping(true) : setStarting(true))}
            >
              {s?.on ? 'Turn off' : 'Turn on'}
            </Button>
          </div>
        ) : (
          <Badge variant="outline">{s?.on ? 'On' : 'Off'}</Badge>
        )}
      </div>
      {turningOn?.running && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> {turningOn.note} You can leave this page.
        </p>
      )}
      {error && !turningOn?.running && (
        <p className="text-xs break-words text-destructive">{error} It is safe to run it again.</p>
      )}
      {turningOn?.result && <QbTransferResultView result={turningOn.result} />}
      {s?.on && canConnect && !turningOn?.running && (
        <>
          <QbSyncButton companyId={companyId} status={s} />
          <QbReceiptAccount companyId={companyId} />
          <OwnerAlertSetting companyId={companyId} />
        </>
      )}

      <QbTurnOnDialog
        companyId={companyId}
        open={starting}
        again={!!s?.on}
        onClose={() => setStarting(false)}
      />
      <Dialog open={stopping} onOpenChange={setStopping}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Turn off the QuickBooks books?</DialogTitle>
            <DialogDescription>
              New bank transactions are no longer entered in QuickBooks and nothing can be edited
              here. What is in QuickBooks stays, and so do the rules — turning it on again goes on
              from them.
            </DialogDescription>
          </DialogHeader>
          {turnOff.isError && (
            <p className="text-sm text-destructive">{(turnOff.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setStopping(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={turnOff.isPending}
              onClick={() => turnOff.mutate(undefined, { onSuccess: () => setStopping(false) })}
            >
              Turn off
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
