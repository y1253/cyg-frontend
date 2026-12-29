import { Loader2 } from 'lucide-react';
import type { QbFile } from '@/api/quickbooksReceipts';
import { ConfirmDialog } from '@/components/Companies/company-detail/ConfirmDialog';
import { useRemoveQbFile } from '@/hooks/quickbooks-books/useRemoveQbFile';

/** Request #76: asked first — QuickBooks cannot bring a deleted file back. */
export function QbRemoveFileDialog({
  companyId,
  transactionId,
  file,
  onClose,
}: {
  companyId: number;
  transactionId: number;
  file: Pick<QbFile, 'key' | 'filename' | 'attachableId'>;
  onClose: () => void;
}) {
  const remove = useRemoveQbFile(companyId);
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && !remove.isPending && onClose()}
      title="Remove this attachment?"
      confirmLabel={
        <>
          {remove.isPending && <Loader2 className="size-4 animate-spin" />} Remove
        </>
      }
      pending={remove.isPending}
      onConfirm={() =>
        remove.mutate({ transactionId, key: file.key }, { onSuccess: () => onClose() })
      }
      error={
        remove.isError && (
          <p className="text-sm break-words text-destructive">{(remove.error as Error).message}</p>
        )
      }
    >
      <span className="break-words">
        “{file.filename}” is removed from this transaction
        {file.attachableId ? ', here and in QuickBooks' : ''}. The transaction itself stays.
      </span>
    </ConfirmDialog>
  );
}
