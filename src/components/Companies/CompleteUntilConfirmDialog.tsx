import type { UntilAction } from '@/api/completeUntil';
import { CompleteConfirmDialog } from './CompleteConfirmDialog';

interface CompleteUntilConfirmDialogProps {
  /** The pending "… till here" action and how many messages it would touch; null = closed. */
  target: { count: number; action: UntilAction } | null;
  onClose: () => void;
  onConfirm: () => void;
  /** What "Read till here" does, in this inbox's words. */
  readDescription: string;
  /** What "Complete till here" does, in this inbox's words. */
  completeDescription: string;
}

/**
 * The range twin of `CompleteConfirmDialog` — "Read till here" / "Complete till here".
 * Its own title and count, because there is no bulk undo; "up to" because the server
 * does the real cut and reports what it actually changed.
 */
export function CompleteUntilConfirmDialog({
  target,
  onClose,
  onConfirm,
  readDescription,
  completeDescription,
}: CompleteUntilConfirmDialogProps) {
  return (
    <CompleteConfirmDialog
      open={target !== null}
      onOpenChange={(open) => { if (!open) onClose(); }}
      onConfirm={onConfirm}
      title={
        target?.action === 'read'
          ? target.count > 1
            ? `Mark ${target.count} messages read?`
            : 'Mark this message read?'
          : target && target.count > 1
            ? `Mark ${target.count} messages complete?`
            : 'Mark this message complete?'
      }
      confirmLabel={
        target?.action === 'read' ? 'Read till here' : 'Complete till here'
      }
      description={
        target?.action === 'read'
          ? readDescription
          : completeDescription
      }
    />
  );
}
