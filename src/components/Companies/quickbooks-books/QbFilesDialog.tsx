import { useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { QbFilesOf, QbNameFile } from '@/api/quickbooksReceipts';
import { useQbFiles } from '@/hooks/quickbooks-books/useQbFiles';
import { QbFileLarge } from './QbFileLarge';
import { QbFileThumb } from './QbFileThumb';
import { QbRemoveFileDialog } from './QbRemoveFileDialog';

const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const idOf = (f: QbNameFile) => `${f.transaction.id}:${f.key}`;

/**
 * Requests #75 / #76: the files of a name (or a transaction) one after the other, without opening
 * its transactions. Management removes one here; adding is only on a transaction (user's rule).
 */
export function QbFilesDialog({
  companyId,
  of,
  title,
  canEdit,
  onClose,
}: {
  companyId: number;
  of: QbFilesOf;
  title: string;
  canEdit: boolean;
  onClose: () => void;
}) {
  const query = useQbFiles(companyId, of);
  const files = query.data ?? [];
  const [picked, setPicked] = useState<{ id: string; at: number } | null>(null);
  const [removing, setRemoving] = useState<QbNameFile | null>(null);
  // The list can change under it: the same file, else (it was removed) the one now in its place.
  const found = picked ? files.findIndex((f) => idOf(f) === picked.id) : 0;
  const at = found >= 0 ? found : Math.min(picked?.at ?? 0, files.length - 1);
  const file = files[at] as QbNameFile | undefined;
  const go = (i: number) => {
    if (files[i]) setPicked({ id: idOf(files[i]), at: i });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (removing) return;
    if (e.key === 'ArrowLeft') go(at - 1);
    else if (e.key === 'ArrowRight') go(at + 1);
    else return;
    e.preventDefault();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="max-h-[94dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-3xl"
        onKeyDown={onKeyDown}
      >
        <DialogHeader>
          <DialogTitle className="pr-8 break-words">Attachments of {title}</DialogTitle>
          <DialogDescription>
            {'nameId' in of
              ? 'Every file on its transactions, the newest first. A file is added on a transaction.'
              : 'Every file on this transaction.'}
          </DialogDescription>
        </DialogHeader>
        {query.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : query.isError ? (
          <p className="text-sm text-destructive">{(query.error as Error).message}</p>
        ) : !file ? (
          <p className="text-sm text-muted-foreground">No attachments.</p>
        ) : (
          <>
            <QbFileLarge key={idOf(file)} companyId={companyId} file={file} />
            <div className="text-xs break-words text-muted-foreground">
              {file.transaction.date &&
                `${new Date(`${file.transaction.date}T00:00:00`).toLocaleDateString()} · `}
              {file.transaction.description} ·{' '}
              <span className="tabular-nums">{money(file.transaction.amount)}</span>
              {file.note && <p>{file.note}</p>}
              {file.error && <p className="text-destructive">Not in QuickBooks: {file.error}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" disabled={at <= 0} onClick={() => go(at - 1)}>
                <ChevronLeft className="size-4" /> Previous
              </Button>
              <span className="text-sm tabular-nums">
                {at + 1} of {files.length}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={at >= files.length - 1}
                onClick={() => go(at + 1)}
              >
                Next <ChevronRight className="size-4" />
              </Button>
              {canEdit && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto text-destructive hover:text-destructive"
                  onClick={() => {
                    setPicked({ id: idOf(file), at });
                    setRemoving(file);
                  }}
                >
                  <Trash2 className="size-4" /> Remove
                </Button>
              )}
            </div>
            {files.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-1">
                {files.map((f, i) => (
                  <QbFileThumb
                    key={idOf(f)}
                    companyId={companyId}
                    file={f}
                    current={i === at}
                    onPick={() => go(i)}
                  />
                ))}
              </div>
            )}
          </>
        )}
        {removing && (
          <QbRemoveFileDialog
            companyId={companyId}
            transactionId={removing.transaction.id}
            file={removing}
            onClose={() => setRemoving(null)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
