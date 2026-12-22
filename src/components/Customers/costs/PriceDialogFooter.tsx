import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';

interface PriceDialogFooterProps {
  /** The price was set by hand — offer "Back to automatic". */
  manual: boolean;
  pending: boolean;
  saveDisabled: boolean;
  saveLabel: string;
  onAutomatic: () => void;
  onSave: () => void;
  onClose: () => void;
}

/** The price dialogs' buttons: Back to automatic (when set by hand) · Cancel · Save. */
export function PriceDialogFooter({
  manual,
  pending,
  saveDisabled,
  saveLabel,
  onAutomatic,
  onSave,
  onClose,
}: PriceDialogFooterProps) {
  return (
    <DialogFooter className="gap-2 sm:justify-between">
      {manual ? (
        <Button variant="ghost" disabled={pending} onClick={onAutomatic}>
          Back to automatic
        </Button>
      ) : (
        <span />
      )}
      <div className="flex gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={pending || saveDisabled} onClick={onSave}>
          {pending ? 'Saving…' : saveLabel}
        </Button>
      </div>
    </DialogFooter>
  );
}
