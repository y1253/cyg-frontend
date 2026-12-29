import { useMemo, type ReactNode } from 'react';
import {
  CheckCheck,
  ChevronRight,
  MailOpen,
  Forward,
  Paperclip,
  Reply,
  ReplyAll,
} from 'lucide-react';
import { ANCHOR_CARD } from './anchor-style';
import type { EmailDetail } from '@/api/gmail';
import { stableEmailAttachmentUrl } from '@/lib/attachment-url';
import { AttachmentPreview } from '../AttachmentPreview';
import { AttachmentSummary } from './AttachmentSummary';
import { EmailBodyFrame } from '../EmailBodyFrame';
import { Linkified } from '../Linkified';
import { SendToReceipts } from '../quickbooks-books/SendToReceipts';
import { RecipientDetails } from '../RecipientDetails';
import { formatEmailDate, formatForwardTime, parseAddressList, senderInitial } from '../message-utils';
import { injectBaseTarget, rewriteInlineImages } from './email-html';
import { ForwardPreview } from './ForwardPreview';

/**
 * One message in an opened email conversation, Gmail-style: a clickable header
 * (sender · date, plus snippet when collapsed) that toggles the full
 * body/attachments below.
 *
 * `isFuture` = newer than the message the user opened: dimmed like the chat thread
 * view, and it stays dimmed while expanded.
 */
export function ThreadMessage({
  message: m,
  isFuture,
  expanded,
  isAnchor,
  expandedForwardIds,
  companyId,
  token,
  accountAddress,
  onToggle,
  onToggleForwardPreview,
  onReplyToThis,
  onReplyAllToThis,
  onForwardThis,
  onCompleteUntil,
  onReadUntil,
  translate,
}: {
  message: EmailDetail;
  isFuture: boolean;
  expanded: boolean;
  /** The message the user opened — its own toolbar buttons already do this. */
  isAnchor: boolean;
  expandedForwardIds: Set<string>;
  companyId: number;
  token: string | null;
  accountAddress: string;
  onToggle: (id: string) => void;
  onToggleForwardPreview: (id: string) => void;
  onReplyToThis: (m: EmailDetail) => void;
  /** Omitted when this message has nobody else on it — the button then hides. */
  onReplyAllToThis?: (m: EmailDetail) => void;
  onForwardThis: (m: EmailDetail) => void;
  /** Complete this message and everything above it in the thread. */
  onCompleteUntil?: (m: EmailDetail) => void;
  onReadUntil?: (m: EmailDetail) => void;
  /**
   * The translate control, assembled by the thread view so the per-message state lives
   * once there rather than one hook instance per card.
   */
  translate?: ReactNode;
}) {
  const strip = (m.attachments ?? []).filter((a) => !a.isInline);

  // Memoised because it feeds the iframe's `srcDoc`. Recomputing it inline handed
  // EmailBodyFrame a NEW STRING on every 15s poll, which reloads the whole iframe
  // document, re-runs its resize effect and resets the height — the body flashing,
  // a more visible version of the same bug as the attachment tiles. With
  // stableEmailAttachmentUrl the rewritten html is byte-identical anyway; this
  // removes the identity churn that made React hand it over regardless.
  //
  // `m.attachments` is a fresh array on every refetch, so it cannot be a dependency —
  // it would invalidate the memo exactly when the memo is meant to hold. The signature
  // below is what actually determines the output: which files, in which order.
  const attachments = m.attachments ?? [];
  const attachmentSig = attachments
    .map((a) => `${a.contentId ?? ''}:${a.filename}:${a.size ?? 0}`)
    .join('|');
  const bodyHtml = useMemo(
    () =>
      m.bodyHtml
        ? injectBaseTarget(
            rewriteInlineImages(m.bodyHtml, attachments, (att) =>
              stableEmailAttachmentUrl(token ?? '', companyId, m.id, att, 'inline'),
            ),
          )
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- attachmentSig, above, deliberately stands in for the unstable `attachments` array.
    [m.bodyHtml, attachmentSig, m.id, companyId, token],
  );

  return (
    <div
      className={[
        // shrink-0: a flex item with overflow-hidden may shrink to nothing in a height-capped
        // thread column (request #9 — the email squeezed to one line once Reply opened).
        'group/msg shrink-0 border rounded-md overflow-hidden transition-opacity',
        isFuture ? 'opacity-50' : '',
        // Expanded-vs-collapsed was the ONLY thing marking the anchor here, which
        // says nothing at a glance in a thread with several cards open.
        isAnchor ? ANCHOR_CARD : '',
      ].join(' ')}
    >
      {/* The arrow is a sibling of the header, not a child — the header is itself
          a <button> and nesting one inside it is invalid HTML. Same reason the
          recipient disclosure sits in its own row below rather than inline. */}
      <div className="flex items-start">
        <button
          type="button"
          onClick={() => onToggle(m.id)}
          className="min-w-0 flex-1 flex items-start gap-3 px-3 py-2.5 text-left hover:bg-muted/40"
        >
          <div className="h-8 w-8 shrink-0 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
            {senderInitial(m.from)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium truncate">{m.from}</span>
              <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">{formatEmailDate(m.date)}</span>
            </div>
            {!expanded && (
              <div className="text-xs text-muted-foreground truncate">{m.snippet}</div>
            )}
          </div>
        </button>
        {/* Reply to / forward THIS message even though newer ones follow it.
            Hidden on the message that is already the target, where the toolbar
            buttons do the same thing. */}
        {/* The till-here action is offered on the ANCHOR too — "everything up to the
            message I opened" is the most likely thing to clear — so it sits outside the
            reply/forward group, which is deliberately hidden there. */}
        {isAnchor && onCompleteUntil && (
          <div className="shrink-0 self-center mr-2 flex items-center gap-0.5 opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100 transition-opacity">
            {onReadUntil && (
              <button
                type="button"
                title="Mark everything up to here read"
                aria-label="Mark everything up to here read"
                onClick={() => onReadUntil(m)}
                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <MailOpen size={14} />
              </button>
            )}
            <button
              type="button"
              title="Mark everything up to here complete"
              aria-label="Mark everything up to here complete"
              onClick={() => onCompleteUntil(m)}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-blue-700"
            >
              <CheckCheck size={14} />
            </button>
          </div>
        )}
        {!isAnchor && (
          <div className="shrink-0 self-center mr-2 flex items-center gap-0.5 opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              title="Reply to this message"
              onClick={() => onReplyToThis(m)}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Reply size={14} />
            </button>
            {onReplyAllToThis && (
              <button
                type="button"
                title="Reply all to this message"
                onClick={() => onReplyAllToThis(m)}
                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ReplyAll size={14} />
              </button>
            )}
            <button
              type="button"
              title="Forward this message"
              onClick={() => onForwardThis(m)}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Forward size={14} />
            </button>
            {onCompleteUntil && (
              <button
                type="button"
                title="Mark everything up to here complete"
                aria-label="Mark everything up to here complete"
                onClick={() => onCompleteUntil(m)}
                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-blue-700"
              >
                <CheckCheck size={14} />
              </button>
            )}
          </div>
        )}
      </div>
      {expanded && (
        // pl-14 lines the details up under the sender name: px-3 (12) + avatar
        // w-8 (32) + gap-3 (12) = 56px.
        <div className="pl-14 pr-3 pb-2 -mt-1.5">
          <RecipientDetails
            from={parseAddressList(m.from)[0] ?? { name: m.from, email: m.from }}
            to={parseAddressList(m.to)}
            cc={parseAddressList(m.cc)}
            date={m.date}
            selfEmail={accountAddress}
          />
        </div>
      )}

      {expanded && (
        <div className="px-3 pt-3 pb-3 flex flex-col gap-3 border-t">
          {m.isForwarded && (
            <div className="flex flex-col gap-1 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-teal-600">
                <Forward size={13} />
                {(m.forwards?.length ?? 0) > 1
                  ? `You forwarded this message ${m.forwards!.length} times`
                  : 'You forwarded this message'}
              </div>
              {m.forwards && m.forwards.length > 0 && (
                <div className="pl-[18px] flex flex-col gap-0.5 text-muted-foreground">
                  {m.forwards.map((f, i) => {
                    const entry = (
                      <>
                        to{' '}
                        <span className="font-medium text-foreground">
                          {f.to || 'unknown recipient'}
                        </span>{' '}
                        · {formatForwardTime(f.at)}
                      </>
                    );
                    // Clickable → expands the full sent forward inline. Legacy
                    // rows (no stored id) stay as plain, non-clickable text.
                    if (!f.messageId) {
                      return <div key={i}>{entry}</div>;
                    }
                    const open = expandedForwardIds.has(f.messageId);
                    return (
                      <div key={i} className="flex flex-col">
                        <button
                          type="button"
                          onClick={() => onToggleForwardPreview(f.messageId!)}
                          className="flex items-center gap-1 text-left hover:text-foreground"
                        >
                          <ChevronRight
                            size={12}
                            className={`shrink-0 transition-transform ${open ? 'rotate-90' : ''}`}
                          />
                          <span>{entry}</span>
                        </button>
                        {open && (
                          <ForwardPreview
                            companyId={companyId}
                            messageId={f.messageId}
                            token={token}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {strip.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Paperclip className="h-3.5 w-3.5" />
                Attachments ({strip.length})
              </div>
              <div className="flex flex-wrap gap-3">
                {strip.map((att) => (
                  // Keyed on the file's own identity, NOT `att.attachmentId` —
                  // Gmail regenerates that id on every threads.get, so keying on
                  // it remounted (and reset) every attachment on each 15s poll.
                  // The url has to be frozen for the same reason and is a SEPARATE
                  // fix: a stable key keeps the element, but a mutating `src` still
                  // makes the browser re-download and blink. Hence
                  // stableEmailAttachmentUrl.
                  <div
                    key={`${m.id}:${att.filename}:${att.size ?? 0}`}
                    className="flex flex-col"
                  >
                    <AttachmentPreview
                      url={stableEmailAttachmentUrl(token ?? '', companyId, m.id, att, 'inline')}
                      downloadUrl={stableEmailAttachmentUrl(token ?? '', companyId, m.id, att, 'attachment')}
                      mimeType={att.mimeType}
                      filename={att.filename}
                      size={att.size}
                    />
                    <SendToReceipts
                      companyId={companyId}
                      source={{
                        kind: 'email_attachment',
                        messageId: m.id,
                        attachmentId: att.attachmentId,
                        filename: att.filename,
                        size: att.size,
                      }}
                      mimeType={att.mimeType}
                      filename={att.filename}
                    />
                    <AttachmentSummary
                      companyId={companyId}
                      messageId={m.id}
                      attachmentId={att.attachmentId}
                      filename={att.filename}
                      size={att.size}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Translation sits ABOVE the body, so somebody who cannot read the original
              finds the control before scrolling past what they cannot read. */}
          {translate}
          <div className="border rounded-md overflow-hidden">
            {bodyHtml ? (
              <EmailBodyFrame html={bodyHtml} />
            ) : (
              <pre className="p-4 text-sm whitespace-pre-wrap font-[Arial,Helvetica,sans-serif]">
                <Linkified text={m.bodyText ?? '(empty)'} />
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
