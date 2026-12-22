import { Clock } from 'lucide-react';
import type { PendingMeta } from './pending-sends';

interface PendingSendStatusProps {
  pending: PendingMeta;
  onRetry: () => void;
  onDiscard: () => void;
  /** The Retry link's colour, the channel's own (teal for texts, emerald for WhatsApp). */
  retryClassName: string;
  /** What a send still in flight says. */
  sendingLabel: string;
}

/**
 * The status line under a bubble THIS browser is still sending: "Sending…", or — once it
 * failed — "Not sent" with Retry / Discard.
 */
export function PendingSendStatus({
  pending,
  onRetry,
  onDiscard,
  retryClassName,
  sendingLabel,
}: PendingSendStatusProps) {
  const failed = pending.sendState === 'failed';
  return failed ? (
    <>
      <span className="font-medium text-destructive">
        Not sent{pending.error ? ` — ${pending.error}` : ''}
      </span>
      <button
        type="button"
        onClick={onRetry}
        className={`font-medium ${retryClassName} underline-offset-2 hover:underline`}
      >
        Retry
      </button>
      <button
        type="button"
        onClick={onDiscard}
        className="text-muted-foreground underline-offset-2 hover:underline"
      >
        Discard
      </button>
    </>
  ) : (
    <>
      <Clock size={10} className="shrink-0" />
      {sendingLabel}
    </>
  );
}
