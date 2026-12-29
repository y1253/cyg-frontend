import { useRef, useState } from 'react';
import { Loader2, Paperclip, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { QbFile, QbLive } from '@/api/quickbooksReceipts';
import { useAttachQbFiles } from '@/hooks/quickbooks-books/useAttachQbFiles';
import { QbFileTile } from './QbFileTile';
import { QbRemoveFileDialog } from './QbRemoveFileDialog';
import { QbReceiptDialog } from './QbReceiptDialog';

/** Request #69: the files on a transaction, seen and added without opening QuickBooks. */
export function QbAttachments({
  companyId,
  transactionId,
  live,
  canEdit,
}: {
  companyId: number;
  transactionId: number;
  live: QbLive;
  /** Management, and it is in QuickBooks. */
  canEdit: boolean;
}) {
  const attach = useAttachQbFiles(companyId, transactionId);
  const input = useRef<HTMLInputElement>(null);
  const [receipt, setReceipt] = useState(false);
  const [removing, setRemoving] = useState<QbFile | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">
          Attachments{live.files.length > 0 && ` (${live.files.length})`}
        </span>
        {live.receipt && (
          <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setReceipt(true)}>
            <Receipt className="size-3.5" />
            {live.receipt.created ? 'Entered from a receipt' : 'Matched to a receipt'}
          </Button>
        )}
        {canEdit && (
          <>
            <Button
              size="sm"
              variant="outline"
              className="ml-auto"
              disabled={attach.isPending}
              onClick={() => input.current?.click()}
            >
              {attach.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Paperclip className="size-4" />
              )}
              Add a file
            </Button>
            <input
              ref={input}
              type="file"
              multiple
              hidden
              accept="image/jpeg,image/png,image/webp,image/gif,.pdf,.csv,.txt,.docx,.xlsx"
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = '';
                if (files.length) attach.mutate(files);
              }}
            />
          </>
        )}
      </div>
      {attach.isError && (
        <p className="text-xs text-destructive">{(attach.error as Error).message}</p>
      )}
      {live.filesError && (
        <p className="text-xs text-destructive">
          QuickBooks&rsquo; own files could not be read: {live.filesError}
        </p>
      )}
      {live.files.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {live.files.map((f) => (
            <div key={f.key} className="flex w-32 flex-col gap-1">
              <QbFileTile
                companyId={companyId}
                transactionId={transactionId}
                file={f}
                onRemove={canEdit ? () => setRemoving(f) : undefined}
              />
              {f.note && <span className="text-xs break-words text-muted-foreground">{f.note}</span>}
              {f.error && (
                <span className="text-xs break-words text-destructive">
                  Not in QuickBooks: {f.error}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        !live.filesError && <p className="text-sm text-muted-foreground">No attachments.</p>
      )}
      {removing && (
        <QbRemoveFileDialog
          companyId={companyId}
          transactionId={transactionId}
          file={removing}
          onClose={() => setRemoving(null)}
        />
      )}
      {receipt && live.receipt && (
        <QbReceiptDialog
          companyId={companyId}
          receiptId={live.receipt.id}
          canEdit={false}
          onClose={() => setReceipt(false)}
        />
      )}
    </div>
  );
}
