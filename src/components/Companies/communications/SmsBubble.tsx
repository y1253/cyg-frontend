import type { SmsItem } from '@/api/phone';
import { formatEmailDate } from '@/components/Companies/message-utils';
import { ANCHOR_RING } from './anchor-style';
import type { PendingMeta } from './pending-sends';
import { useTranslation } from '@/hooks/ai/useTranslation';
import { TranslateControl } from './TranslatePanel';
import { SmsAttachment } from './SmsAttachment';
import { BubbleHoverActions } from './BubbleHoverActions';
import { PendingSendStatus } from './PendingSendStatus';

interface SmsBubbleProps {
  companyId: number;
  message: SmsItem;
  dimmed: boolean;
  /**
   * Set while THIS browser is still uploading the message.
   *
   * ⚠️ A failed send keeps its bubble rather than disappearing. A text that vanishes on
   * failure looks exactly like one that was sent, which is the worst outcome available
   * for a message somebody believes they sent.
   */
  pending?: PendingMeta;
  onRetry: () => void;
  onDiscard: () => void;
  translation: ReturnType<typeof useTranslation>;
  anchorRef?: React.Ref<HTMLDivElement>;
  /** THE message the reader opened. See `ANCHOR_RING`. */
  isAnchor?: boolean;
  /** Go to this message: it becomes the anchor, and the composer quotes it. */
  onReply: () => void;
  /** Complete this message and everything above it. */
  onCompleteUntil: () => void;
  onReadUntil: () => void;
}

/** One message. Ours on the right, theirs on the left — the universal SMS idiom. */
export function SmsBubble({
  companyId,
  message: m,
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
}: SmsBubbleProps) {
  const own = m.direction === 'outbound';
  const failed = pending?.sendState === 'failed';
  return (
    <div
      ref={anchorRef}
      className={[
        'flex flex-col gap-1 transition-opacity',
        own ? 'items-end' : 'items-start',
        dimmed ? 'opacity-50' : '',
        // Sending is dimmed; FAILED is not — a failure has to be more visible than the
        // messages around it, not less.
        pending && !failed ? 'opacity-70' : '',
      ].join(' ')}
    >
      {/* The bubble and its hover action share a row — `ChatBubble`'s shape. Reversed for
          our own messages so the button stays on the inside edge rather than the margin. */}
      <div
        className={[
          'group/msg flex max-w-[75%] items-center gap-1.5',
          own ? 'flex-row-reverse' : '',
        ].join(' ')}
      >
        <div
          className={[
            'flex min-w-0 flex-col gap-2 rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words',
            isAnchor ? ANCHOR_RING : '',
            own ? 'bg-teal-600 text-white' : 'bg-muted text-foreground',
          ].join(' ')}
        >
          {/* The attachments, above the text — the order every phone uses. `media` is
              present only in a thread; the inbox row still shows the count, because
              listing media costs a provider request per message. */}
          {m.media?.map((file) => (
            <SmsAttachment key={file.sid} companyId={companyId} media={file} messageSid={m.sid} />
          ))}
          {/* A message still uploading has no server media to fetch, so it renders from
              the local file. This is the whole point of the pending row: the picture is
              on screen the instant Send is pressed, rather than after a multi-megabyte
              upload and a refetch. */}
          {pending?.previews.map((url) => (
            <img
              key={url}
              src={url}
              alt=""
              className="max-h-48 w-auto rounded-lg object-contain"
            />
          ))}
          {/* A picture with no words is an ordinary message, so it gets no placeholder
              text. The count is still the fallback when the bytes could not be listed. */}
          {m.body ||
            (m.media?.length
              ? null
              : m.numMedia > 0
                ? `(${m.numMedia} attachment${m.numMedia === 1 ? '' : 's'})`
                : '(no text)')}
        </div>
        {/* ⚠️ Every hover action is hidden while a message is pending. None of them can
            work on a row the server has never seen: reply quotes it, and the two
            till-here actions would post a `pending:` id that no route can resolve. */}
        {!pending && (
          <BubbleHoverActions
            onReply={onReply}
            onReadUntil={onReadUntil}
            onCompleteUntil={onCompleteUntil}
          />
        )}
      </div>
      {/* Translation is offered on messages the CUSTOMER wrote — our own are already in
          whatever language we chose to write them in. */}
      {!own && !pending && (
        <TranslateControl
          id={m.id}
          text={m.body}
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
            retryClassName="text-teal-700"
            sendingLabel="Sending…"
          />
        ) : (
          <>
            {formatEmailDate(m.at)}
            {/* A failed text looks identical to a sent one without this. */}
            {m.errorCode !== null && (
              <span className="ml-1 text-destructive">
                · failed ({m.errorCode})
              </span>
            )}
          </>
        )}
      </span>
    </div>
  );
}
