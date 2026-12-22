import { useEffect, useRef } from 'react';
import { AlertTriangle, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useQboImport } from '@/hooks/quickbooks/useQboImport';
import { PeriodStep } from './qbo-import/PeriodStep';
import { ReviewStep } from './qbo-import/ReviewStep';
import { DoneStep } from './qbo-import/DoneStep';

/**
 * step11.md (2026-11-25): the popup behind "Turn on" (and "Re-run QuickBooks import"). The
 * company's QuickBooks history is read and turned into the customer's own rules; every mess
 * in it is asked here, the AI checks the result, and only when the admin applies is the push
 * to QuickBooks switched on. It all runs on the server (`quickbooks-import`) — this window
 * only sends the admin's choices over the realtime socket and draws the snapshots that come
 * back, so closing it and opening it again picks the import up where it was.
 */
export function QboImportDialog({
  companyId,
  open,
  turnOn,
  onClose,
}: {
  companyId: number;
  open: boolean;
  /** Opened from "Turn on": the push is switched on when the import is done. */
  turnOn: boolean;
  onClose: () => void;
}) {
  const { snapshot, error, sending, send, reset } = useQboImport(companyId, open);
  const opened = useRef(false);

  useEffect(() => {
    if (!open) {
      opened.current = false;
      return;
    }
    if (opened.current) return;
    opened.current = true;
    reset();
    void send({ action: 'open', turnOn });
  }, [open, turnOn, send, reset]);

  const s = snapshot;
  const busy = !s || s.state === 'LOADING' || s.state === 'APPLYING';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Set up rules from QuickBooks</DialogTitle>
          <DialogDescription>
            The company&rsquo;s QuickBooks history is turned into its own name and description
            rules here, so new bank transactions are named and filed the way QuickBooks has them.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          {!s ? (
            <Progress lines={['Opening…']} />
          ) : s.state === 'PERIOD' ? (
            <PeriodStep busy={sending} onStart={(since) => void send({ action: 'period', since })} />
          ) : s.state === 'LOADING' || s.state === 'APPLYING' ? (
            <Progress lines={s.log} />
          ) : s.state === 'REVIEW' ? (
            <ReviewStep s={s} sending={sending} send={send} />
          ) : s.state === 'DONE' ? (
            <DoneStep s={s} />
          ) : (
            <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
              <span>{s.error ?? 'The import failed.'}</span>
            </div>
          )}
          {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex gap-2">
            {s && s.turnOn && ['PERIOD', 'REVIEW', 'FAILED'].includes(s.state) && (
              <Button
                variant="ghost"
                disabled={sending}
                onClick={() => void send({ action: 'skip-import' })}
              >
                Turn on without the import
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {s?.state === 'FAILED' && (
              <Button
                variant="outline"
                disabled={sending}
                onClick={() => void send({ action: 'open', turnOn })}
              >
                Start again
              </Button>
            )}
            {s && s.state !== 'DONE' && s.state !== 'APPLYING' && (
              <Button
                variant="outline"
                disabled={sending}
                onClick={() => {
                  void send({ action: 'cancel' });
                  onClose();
                }}
              >
                Cancel import
              </Button>
            )}
            <Button variant={s?.state === 'DONE' ? 'default' : 'ghost'} onClick={onClose}>
              {s?.state === 'DONE' ? 'Close' : busy ? 'Hide' : 'Close for now'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Progress({ lines }: { lines: string[] }) {
  const last = lines.length ? lines[lines.length - 1] : 'Working…';
  return (
    <div className="flex flex-col gap-3 py-6">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Loader2 className="size-4 animate-spin text-teal-600" /> {last}
      </div>
      {lines.length > 1 && (
        <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
          {lines.slice(0, -1).map((l, i) => (
            <li key={i} className="flex items-center gap-1.5">
              <Check className="size-3 text-teal-600" /> {l}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

