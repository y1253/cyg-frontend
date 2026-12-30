import { Loader2 } from 'lucide-react';
import type { QbRule } from '@/api/quickbooksBooks';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useSetQbNameActive } from '@/hooks/quickbooks-books/useSetQbNameActive';

/** Request #64: what making a name inactive (or active again) does, before it is done. */
export function QbNameActiveDialog({
  companyId,
  row,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  onClose: () => void;
}) {
  const save = useSetQbNameActive(companyId);
  const active = !row.active;
  return (
    <Dialog open onOpenChange={(o) => !o && !save.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words">
            Make {row.name} {active ? 'active' : 'inactive'}?
          </DialogTitle>
          <DialogDescription>QuickBooks is changed at once.</DialogDescription>
        </DialogHeader>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
          {active ? (
            <li>New bank transactions with its descriptions get this name again.</li>
          ) : (
            <>
              <li>Its transactions stay as they are, under this name.</li>
              <li>
                Its bank descriptions are kept, but not used while it is inactive. A new transaction
                that nothing else recognizes may still make the name again.
              </li>
              {row.primary && <li>Another name of this business becomes the primary one.</li>}
              <li>To find it later, choose “Inactive names” above the list.</li>
            </>
          )}
        </ul>
        {save.isError && (
          <p className="text-sm break-words text-destructive">{(save.error as Error).message}</p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={save.isPending}
            onClick={() => save.mutate({ row, active }, { onSuccess: onClose })}
          >
            {save.isPending && <Loader2 className="size-4 animate-spin" />} Make{' '}
            {active ? 'active' : 'inactive'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
