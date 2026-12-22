import { CheckCheck, Forward, MailOpen, Paperclip, Reply } from 'lucide-react';
import { EmailBodyFrame } from './EmailBodyFrame';
import { Linkified } from './Linkified';
import { AttachmentPreview } from './AttachmentPreview';
import type { MarkableField } from './communications/complete-until';
import type { UntilAction } from '@/api/completeUntil';
import { formatEmailDate, senderInitial } from './message-utils';
import { RecipientDetails } from './RecipientDetails';
import { internalAttachmentUrl } from '@/api/internalMessages';
import type { InternalMessageDetail } from '@/api/internalMessages';
import { InternalForwardBanner } from './InternalForwardBanner';

interface InternalThreadMessageProps {
  message: InternalMessageDetail;
  /** Newer than the message the user opened: dimmed. */
  isFuture: boolean;
  expandedThreadIds: Set<number>;
  /** Expanded while nothing is yet, so the pane is never all-collapsed. */
  fallbackExpandId: number | null;
  /** The message the thread was opened on (or re-anchored to). */
  openMsgId: number | null;
  token: string | null;
  selfId?: number;
  selfEmail?: string;
  expandedForwardIds: Set<number>;
  onToggle: (id: number) => void;
  onToggleForwardPreview: (messageId: number) => void;
  /** Opens the "… till here" confirmation. */
  onUntil: (target: { messageId: number; count: number; action: UntilAction }) => void;
  /** How many messages a "till here" action would touch. */
  untilCount: (anchorId: number, field: MarkableField) => number;
  /** Re-anchor the thread to this message and reply to / forward it. */
  onNavigate: (m: InternalMessageDetail, mode: 'reply' | 'forward') => void;
}

/**
 * One message in the opened conversation, Gmail-style: a clickable header
 * (sender · date, plus the snippet when collapsed) that toggles the full
 * body/attachments below. `isFuture` = newer than the message the user opened:
 * dimmed like the chat thread, and it stays dimmed while expanded.
 */
export function InternalThreadMessage({
  message: m,
  isFuture,
  expandedThreadIds,
  fallbackExpandId,
  openMsgId,
  token,
  selfId,
  selfEmail,
  expandedForwardIds,
  onToggle,
  onToggleForwardPreview,
  onUntil,
  untilCount,
  onNavigate,
}: InternalThreadMessageProps) {
  // Fall back to one message expanded before the init effect has run, so the
  // pane is never all-collapsed — and never auto-opens a dimmed message.
  const expanded =
    expandedThreadIds.has(m.id) ||
    (expandedThreadIds.size === 0 && m.id === fallbackExpandId);
  return (
    <div
      // shrink-0: this card sits in a fixed-height flex column, and `overflow-hidden` lets a
      // flex item shrink to nothing — opening Reply squeezed the email to one line (request #9).
      className={`group/msg shrink-0 border rounded-md overflow-hidden transition-opacity ${
        isFuture ? 'opacity-50' : ''
      }`}
    >
      {/* The action buttons are siblings of the header, not children — the
          header is itself a <button> and nesting one inside it is invalid HTML.
          Same reason the recipient disclosure sits in its own row below. */}
      <div className="flex items-start">
        <button
          type="button"
          onClick={() => onToggle(m.id)}
          className="min-w-0 flex-1 flex items-start gap-3 px-3 py-2.5 text-left hover:bg-muted/40"
        >
          <div className="h-8 w-8 shrink-0 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xs font-semibold">
            {senderInitial(m.from.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium truncate">
                {m.from.name}
                {m.isOwn && (
                  <span className="text-xs text-muted-foreground font-normal"> (you)</span>
                )}
              </span>
              <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">
                {formatEmailDate(m.date)}
              </span>
            </div>
            {!expanded && (
              <div className="text-xs text-muted-foreground truncate">{m.snippet}</div>
            )}
          </div>
        </button>
        {/* Offered on the anchor too, unlike reply/forward: "everything up to the
            message I opened" is the most likely thing to clear. */}
        <div className="shrink-0 self-center mr-1 flex items-center gap-0.5 opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            title="Mark everything up to here read"
            aria-label="Mark everything up to here read"
            onClick={() =>
              onUntil({
                messageId: m.id,
                count: untilCount(m.id, 'isRead'),
                action: 'read',
              })
            }
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <MailOpen size={14} />
          </button>
          <button
            type="button"
            title="Mark everything up to here complete"
            aria-label="Mark everything up to here complete"
            onClick={() =>
              onUntil({
                messageId: m.id,
                count: untilCount(m.id, 'isCompleted'),
                action: 'complete',
              })
            }
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-blue-700"
          >
            <CheckCheck size={14} />
          </button>
        </div>
        {/* Reply to / forward THIS message even though newer ones follow it.
            Hidden on the message that is already the target, where the toolbar
            buttons do the same thing. */}
        {m.id !== openMsgId && (
          <div className="shrink-0 self-center mr-2 flex items-center gap-0.5 opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              title="Reply to this message"
              onClick={() => onNavigate(m, 'reply')}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Reply size={14} />
            </button>
            <button
              type="button"
              title="Forward this message"
              onClick={() => onNavigate(m, 'forward')}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Forward size={14} />
            </button>
          </div>
        )}
      </div>
      {expanded && (
        // pl-14 lines the details up under the sender name: px-3 (12) + avatar
        // w-8 (32) + gap-3 (12) = 56px.
        <div className="pl-14 pr-3 pb-2 -mt-1.5">
          <RecipientDetails
            from={{ name: m.from.name, email: m.from.email }}
            to={m.to.map((u) => ({ name: u.name, email: u.email }))}
            cc={m.cc.map((u) => ({ name: u.name, email: u.email }))}
            bcc={m.bcc.map((u) => ({ name: u.name, email: u.email }))}
            date={m.date}
            selfEmail={selfEmail}
          />
        </div>
      )}

      {expanded && (
        <div className="px-3 pt-3 pb-3 flex flex-col gap-3 border-t">
          {m.isForwarded && (
            <InternalForwardBanner
              forwards={m.forwards}
              selfId={selfId}
              expandedForwardIds={expandedForwardIds}
              onToggleForwardPreview={onToggleForwardPreview}
            />
          )}
          {m.attachments.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Paperclip className="h-3.5 w-3.5" />
                Attachments ({m.attachments.length})
              </div>
              <div className="flex flex-wrap gap-3">
                {m.attachments.map((att) => (
                  <AttachmentPreview
                    key={att.id}
                    url={internalAttachmentUrl(token ?? '', att.id, 'inline')}
                    downloadUrl={internalAttachmentUrl(token ?? '', att.id, 'attachment')}
                    mimeType={att.mimeType}
                    filename={att.filename}
                    size={att.size}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="border rounded-md overflow-hidden">
            {/* Bodies are user-authored HTML — render in the sandboxed iframe,
                never into this document. */}
            {m.bodyHtml ? (
              <EmailBodyFrame html={m.bodyHtml} />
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
