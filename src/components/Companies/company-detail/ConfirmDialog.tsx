import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** The question, rendered inside the muted paragraph. */
  children: React.ReactNode;
  /** Shown between the question and the buttons (e.g. a mutation's error). */
  error?: React.ReactNode;
  confirmLabel: React.ReactNode;
  onConfirm: () => void;
  /** Disables the confirm button while the action runs. */
  pending?: boolean;
}

/**
 * The small destructive "are you sure?" dialog the company page uses for todos, links,
 * schedules and a permanent delete. Cancel closes it through `onOpenChange(false)`.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  error,
  confirmLabel,
  onConfirm,
  pending,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">
          {children}
        </p>
        {error}
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={pending}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
