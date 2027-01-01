import { useRef, useState } from 'react';
import { FileUp, Loader2, Paperclip, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { QbReceipt, QbReceiptStatus } from '@/api/quickbooksReceipts';
import { useAddQbReceipts } from '@/hooks/quickbooks-books/useAddQbReceipts';
import { useQbReceiptAction } from '@/hooks/quickbooks-books/useQbReceiptAction';
import { isWorking, useQbReceipts } from '@/hooks/quickbooks-books/useQbReceipts';
import { cn } from '@/lib/utils';
import { QbReceiptDialog } from './QbReceiptDialog';
import { QbReceiptFrom } from './QbReceiptFrom';
import { fmtDay, money } from './receipt-form';

const LABEL: Record<QbReceiptStatus, string> = {
  PENDING: 'Waiting',
  READING: 'Reading…',
  WAITING: 'Waiting for the bank',
  REVIEW: 'To review',
  POSTING: 'Saving in QuickBooks…',
  POSTED: 'In QuickBooks',
  FAILED: 'Not read',
  DISMISSED: 'Dismissed',
};
const MAX_FILES = 10;

/** Request #70: the company's receipts — dropped here, read, and entered in QuickBooks. */
export function QbReceiptsDialog({ companyId, onClose }: { companyId: number; onClose: () => void }) {
  const receipts = useQbReceipts(companyId);
  const add = useAddQbReceipts(companyId);
  const act = useQbReceiptAction(companyId);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [tooMany, setTooMany] = useState(false);
  const rows = receipts.data?.rows ?? [];
  const waits = (r: QbReceipt) => r.status === 'REVIEW' || r.status === 'FAILED';
  const sorted = [...rows.filter(waits), ...rows.filter((r) => !waits(r))];

  const send = (list: FileList | null) => {
    const files = [...(list ?? [])];
    setTooMany(files.length > MAX_FILES);
    if (files.length && files.length <= MAX_FILES) add.mutate(files);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Receipts</DialogTitle>
          <DialogDescription>
            Each one is read, matched to its bank transaction and split by product in QuickBooks,
            with the file attached.
            {receipts.data?.fallback &&
              ` With no bank transaction 5 days after the purchase it becomes an expense on ${receipts.data.fallback.name}.`}
          </DialogDescription>
        </DialogHeader>
        <button
          type="button"
          disabled={add.isPending}
          className={cn(
            'flex flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground hover:bg-muted/50',
            over && 'border-primary bg-muted',
          )}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (!add.isPending) send(e.dataTransfer.files);
          }}
        >
          {add.isPending ? <Loader2 className="size-5 animate-spin" /> : <FileUp className="size-5" />}
          Drop receipts here, or click to choose
          <span className="text-xs">Pictures or PDF, up to {MAX_FILES} at a time, 25 MB each</span>
        </button>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
          onChange={(e) => {
            send(e.target.files);
            e.target.value = '';
          }}
        />
        {tooMany && <p className="text-sm text-destructive">Add up to {MAX_FILES} files at a time.</p>}
        {add.isError && <p className="text-sm text-destructive">{(add.error as Error).message}</p>}
        {add.data?.refused.map((text) => (
          <p key={text} className="text-sm text-destructive">
            {text}
          </p>
        ))}
        {act.isError && <p className="text-sm text-destructive">{(act.error as Error).message}</p>}

        {receipts.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : receipts.isError ? (
          <p className="text-sm text-destructive">{(receipts.error as Error).message}</p>
        ) : !rows.length ? (
          <p className="text-sm text-muted-foreground">No receipts yet.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {sorted.map((r) => (
              <li key={r.id} className="flex items-start gap-2 px-3 py-2 text-sm">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 flex-col text-left hover:underline disabled:no-underline"
                  disabled={isWorking(r.status)}
                  onClick={() => setOpen(r.id)}
                >
                  <span className="flex max-w-full items-center gap-1.5 font-medium">
                    <Paperclip className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{r.vendor ?? r.file.filename}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {[
                      r.date && fmtDay(r.date),
                      r.cardLast4 && `card ${r.cardLast4}`,
                      r.transaction?.account,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {(r.reason || r.attachError) && (
                    <span
                      className={cn(
                        'text-xs break-words',
                        r.status === 'FAILED' || r.attachError
                          ? 'text-destructive'
                          : r.status === 'WAITING'
                            ? 'text-muted-foreground'
                            : 'text-amber-700',
                      )}
                    >
                      {r.reason ?? `The file is not in QuickBooks yet: ${r.attachError}`}
                    </span>
                  )}
                </button>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <QbReceiptFrom companyId={companyId} file={r.file} />
                  {r.total !== null && (
                    <span className="tabular-nums">
                      {money(r.total)} {r.currency}
                    </span>
                  )}
                  <Badge variant={r.status === 'REVIEW' ? 'default' : 'outline'}>
                    {isWorking(r.status) && <Loader2 className="size-3 animate-spin" />}
                    {LABEL[r.status]}
                  </Badge>
                  {(r.status === 'FAILED' || (r.status === 'POSTED' && !r.attached && !r.fileRemoved)) && (
                    <span className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={act.isPending}
                        onClick={() => act.mutate({ id: r.id, action: 'retry' })}
                      >
                        <RefreshCw className="size-3.5" /> Try again
                      </Button>
                      {r.status === 'FAILED' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={act.isPending}
                          onClick={() => act.mutate({ id: r.id, action: 'dismiss' })}
                        >
                          Dismiss
                        </Button>
                      )}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {open !== null && (
          <QbReceiptDialog
            companyId={companyId}
            receiptId={open}
            canEdit
            onClose={() => setOpen(null)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
