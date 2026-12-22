import { CheckCheck, MailOpen, Reply } from 'lucide-react';

interface BubbleHoverActionsProps {
  /** Go to this message: it becomes the anchor, and the composer quotes it. */
  onReply: () => void;
  /** Complete this message and everything above it. */
  onCompleteUntil: () => void;
  onReadUntil: () => void;
}

/**
 * The hover actions beside an SMS / WhatsApp bubble: reply, read till here, complete
 * till here. The caller hides them while the message is still pending.
 */
export function BubbleHoverActions({
  onReply,
  onCompleteUntil,
  onReadUntil,
}: BubbleHoverActionsProps) {
  return (
    <>
      <button
        type="button"
        title="Reply to this message"
        aria-label="Reply to this message"
        onClick={onReply}
        className="shrink-0 rounded p-1 text-muted-foreground opacity-0 hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover/msg:opacity-100"
      >
        <Reply size={13} />
      </button>
      {/* Read, then complete: they read left-to-right in the order somebody does them,
          and read is the lighter of the two — it changes what is bold, not what is on
          the worklist. */}
      <button
        type="button"
        title="Mark everything up to here read"
        aria-label="Mark everything up to here read"
        onClick={onReadUntil}
        className="shrink-0 rounded p-1 text-muted-foreground opacity-0 hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover/msg:opacity-100"
      >
        <MailOpen size={13} />
      </button>
      <button
        type="button"
        title="Mark everything up to here complete"
        aria-label="Mark everything up to here complete"
        onClick={onCompleteUntil}
        className="shrink-0 rounded p-1 text-muted-foreground opacity-0 hover:bg-muted hover:text-blue-700 focus-visible:opacity-100 group-hover/msg:opacity-100"
      >
        <CheckCheck size={13} />
      </button>
    </>
  );
}
