import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { QbNameFieldsEdit, QbRule } from '@/api/quickbooksBooks';
import { useEditQbName } from '@/hooks/quickbooks-books/useEditQbName';
import { QbSkippedNote } from './QbSkippedNote';

/** Request #88: a value picked on a "-mix" goes on every line of its transactions — asked first. */
export function QbMixConfirmDialog({
  companyId,
  row,
  label,
  edit: change,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  /** "Class: Project 26". */
  label: string;
  edit: { category?: string } & QbNameFieldsEdit;
  onClose: () => void;
}) {
  const edit = useEditQbName(companyId);
  return (
    <Dialog open onOpenChange={(o) => !o && !edit.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words">Put &ldquo;{label}&rdquo; on every line?</DialogTitle>
          <DialogDescription>
            Every line of {row.count === 1 ? 'the transaction' : `the ${row.count} transactions`} of{' '}
            {row.name} gets it in QuickBooks, and what the lines had is replaced. One whose lines are
            all the same then goes to the name of its category. This cannot be undone with one click.
          </DialogDescription>
        </DialogHeader>
        <QbSkippedNote skipped={edit.data?.skipped ?? []} />
        {edit.isError && <p className="text-sm text-destructive">{(edit.error as Error).message}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={edit.isPending}>
            {edit.isSuccess ? 'Close' : 'Cancel'}
          </Button>
          {!edit.isSuccess && (
            <Button
              type="button"
              disabled={edit.isPending}
              onClick={() =>
                edit.mutate(
                  { row, edit: change },
                  { onSuccess: (r) => !r.skipped?.length && onClose() },
                )
              }
            >
              {edit.isPending && <Loader2 className="size-4 animate-spin" />} Change every line
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
