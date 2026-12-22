import { AlertCircle, Check, CheckCheck } from 'lucide-react';
import type { WhatsAppItem } from '@/api/whatsapp';
import { formatEmailDate } from '@/components/Companies/message-utils';
import { ANCHOR_RING } from './anchor-style';
import { isPendingId, type PendingMeta } from './pending-sends';
import { useTranslation } from '@/hooks/ai/useTranslation';
import { TranslateControl } from './TranslatePanel';
import { WhatsAppBubbleContent } from './WhatsAppBubbleContent';
import { BubbleHoverActions } from './BubbleHoverActions';
import { PendingSendStatus } from './PendingSendStatus';
import { whatsappBubblePreview } from './whatsapp-bubble-preview';

interface WhatsAppBubbleProps {
  message: WhatsAppItem;
  token: string | null;
  companyId: number;
  dimmed: boolean;
  anchorRef?: React.Ref<HTMLDivElement>;
  /** THE message the reader opened. See `ANCHOR_RING`. */
  isAnchor?: boolean;
  /**
   * Set while THIS browser is still uploading the message. A failed send keeps its
   * bubble rather than vanishing — see `PendingMeta`.
   */
  pending?: PendingMeta;
  onRetry: () => void;
  onDiscard: () => void;
  translation: ReturnType<typeof useTranslation>;
  /** Go to this message: it becomes the anchor, and the composer quotes it. */
  onReply: () => void;
  /** Complete this message and everything above it. */
  onCompleteUntil: () => void;
  onReadUntil: () => void;
  /** Resolve `replyToMessageId` against the loaded thread. */
  quotedOf: (m: WhatsAppItem) => WhatsAppItem | null;
  /** Go to the quoted original. Same path the Reply arrow takes, as in `ChatBubble`. */
  onNavigateToMessage: (m: WhatsAppItem) => void;
}

/** Delivery ticks, WhatsApp's own idiom: one grey, two grey, two blue. */
function DeliveryTicks({ message: m }: { message: WhatsAppItem }) {
  if (m.direction !== 'outbound' || !m.status) return null;
  switch (m.status) {
    case 'sent':
      return <Check size={12} className="inline text-muted-foreground" aria-label="Sent" />;
    case 'delivered':
      return <CheckCheck size={12} className="inline text-muted-foreground" aria-label="Delivered" />;
    case 'read':
      return <CheckCheck size={12} className="inline text-sky-500" aria-label="Read" />;
    case 'failed':
      return (
        <span className="inline-flex items-center gap-0.5 text-destructive">
          <AlertCircle size={11} /> Not delivered{m.errorCode ? ` (${m.errorCode})` : ''}
        </span>
      );
  }
}

/** One message. Ours on the right, theirs on the left. */
export function WhatsAppBubble({
  message: m,
  token,
  companyId,
  dimmed,
  anchorRef,
  isAnchor,
  pending,
  onRetry,
  onDiscard,
  translation,
  onReply,
  onCompleteUntil,
  onReadUntil,
  quotedOf,
  onNavigateToMessage,
}: WhatsAppBubbleProps) {
  const own = m.direction === 'outbound';
  const quoted = quotedOf(m);
  // Resolved, and real: an optimistic row carries a synthetic id that must never be
  // written to the persisted anchor.
  const canJumpToQuoted = !!quoted && !isPendingId(quoted.id);
  const failed = pending?.sendState === 'failed';
  return (
    <div
      ref={anchorRef}
      className={[
        'flex flex-col gap-1 transition-opacity',
        own ? 'items-end' : 'items-start',
        dimmed ? 'opacity-50' : '',
        // Sending is dimmed; FAILED is not — a failure must be more visible than the
        // messages around it, not less.
        pending && !failed ? 'opacity-70' : '',
      ].join(' ')}
    >
      {/* The bubble and its hover action share a row — `ChatBubble`'s shape. Reversed for
          our own messages so the button sits on the inside edge, not the margin. */}
      <div
        className={[
          'group/msg flex max-w-[75%] items-center gap-1.5',
          own ? 'flex-row-reverse' : '',
        ].join(' ')}
      >
        <div
          className={[
            'min-w-0 rounded-2xl px-3 py-2 text-sm',
          isAnchor ? ANCHOR_RING : '',
            own ? 'bg-emerald-100 text-emerald-950' : 'bg-muted text-foreground',
          ].join(' ')}
        >
          {/* The quoted original, above the reply — what WhatsApp itself draws. A quote
              whose target is outside the loaded page degrades to a label rather than
              costing a lookup per bubble, the same trade `ChatBubble` makes. */}
          {m.replyToMessageId !== null && (
            <div
              // Click to go to the original, exactly as `ChatBubble` does. Inert when the
              // target is outside the loaded page (nothing to jump to) or is an optimistic
              // row — a `pending:` id must never reach the anchor, which is persisted.
              role={canJumpToQuoted ? 'button' : undefined}
              title={canJumpToQuoted ? 'Go to this message' : undefined}
              onClick={
                canJumpToQuoted ? () => onNavigateToMessage(quoted) : undefined
              }
              className={[
                'mb-1.5 border-l-2 pl-2 text-xs',
                own ? 'border-emerald-500/60' : 'border-muted-foreground/40',
                canJumpToQuoted ? 'cursor-pointer hover:opacity-80' : '',
              ].join(' ')}
            >
              {quoted ? (
                <span className="line-clamp-2 opacity-70">
                  {quoted.body || whatsappBubblePreview(quoted)}
                </span>
              ) : (
                <span className="italic opacity-60">Quoted a message</span>
              )}
            </div>
          )}
          {/* A message still uploading has no server media to fetch, so it renders from
              the local file — the picture is on screen the instant Send is pressed. */}
          {pending?.previews.map((url) => (
            <img
              key={url}
              src={url}
              alt=""
              className="mb-1 max-h-48 w-auto rounded-lg object-contain"
            />
          ))}
          {pending ? (
            <span className="whitespace-pre-wrap break-words">
              {m.body || (m.filename ?? '')}
            </span>
          ) : (
            <WhatsAppBubbleContent message={m} token={token} companyId={companyId} />
          )}
        </div>
        {!pending && (
          <BubbleHoverActions
            onReply={onReply}
            onReadUntil={onReadUntil}
            onCompleteUntil={onCompleteUntil}
          />
        )}
      </div>
      {/* Offered on messages the CUSTOMER wrote — ours are already in the language we
          chose. A voice note's `body` is null until it is transcribed, and the control
          hides itself when there is no text, so the two features compose without either
          knowing about the other. */}
      {!own && !pending && (
        <TranslateControl
          id={m.id}
          text={m.body ?? ''}
          translation={translation.textFor(m.id)}
          busy={translation.isBusy(m.id)}
          error={translation.errorFor(m.id)}
          shown={translation.isShown(m.id)}
          onToggle={(id, text) => void translation.toggle(id, text)}
        />
      )}
      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
        {pending ? (
          <PendingSendStatus
            pending={pending}
            onRetry={onRetry}
            onDiscard={onDiscard}
            retryClassName="text-emerald-700"
            sendingLabel={pending.stateLabel ?? 'Sending…'}
          />
        ) : (
          <>
            {formatEmailDate(m.at)}
            <DeliveryTicks message={m} />
          </>
        )}
      </span>
    </div>
  );
}
