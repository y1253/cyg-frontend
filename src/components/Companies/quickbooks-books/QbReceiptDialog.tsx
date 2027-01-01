import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useQbReceipt } from '@/hooks/quickbooks-books/useQbReceipt';
import { QbReceiptReview } from './QbReceiptReview';
import { QbReceiptView } from './QbReceiptView';

/** One receipt: checked and saved while it waits, else read only. */
export function QbReceiptDialog({
  companyId,
  receiptId,
  canEdit,
  onClose,
}: {
  companyId: number;
  receiptId: number;
  canEdit: boolean;
  onClose: () => void;
}) {
  const receipt = useQbReceipt(companyId, receiptId);
  const r = receipt.data;
  // One that waits for the bank can be entered by hand at once.
  const open = r?.status === 'REVIEW' || r?.status === 'WAITING';
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="break-words">
            {r ? (r.vendor ?? r.file.filename) : 'Receipt'}
          </DialogTitle>
          <DialogDescription>
            {r && open
              ? (r.reason ?? 'Check it, then save it in QuickBooks.')
              : 'What was read off the receipt.'}
          </DialogDescription>
        </DialogHeader>
        {receipt.isLoading ? (
          <Loader2 className="mx-auto my-10 size-5 animate-spin text-muted-foreground" />
        ) : !r ? (
          <p className="text-sm text-destructive">{(receipt.error as Error).message}</p>
        ) : open && canEdit ? (
          // Another transaction or state from the server starts the form again.
          <QbReceiptReview
            key={`${r.id}:${r.transactionId}:${r.payAccountQboId}`}
            companyId={companyId}
            receipt={r}
            onDone={onClose}
          />
        ) : (
          <QbReceiptView companyId={companyId} receipt={r} />
        )}
      </DialogContent>
    </Dialog>
  );
}
