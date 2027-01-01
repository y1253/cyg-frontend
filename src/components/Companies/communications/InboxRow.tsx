import { CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { isPendingId } from './pending-sends';
import { formatEmailDate, senderInitial } from '../message-utils';
import {
  isImplicitlyRead,
  KIND_STYLES,
  type UnifiedItem,
} from './types';
import { draftRecipients, rowDate } from './inbox-row/inbox-row-utils';
import { RowTitle } from './inbox-row/RowTitle';
import { RowBody } from './inbox-row/RowBody';

/**
 * One row in the message list.
 *
 * This was written out three times: the email row and the chat row in the unified
 * inbox, and a third copy for the email-only folders (Sent/Spam/Trash) that was the
 * email row minus its checkbox and kind badge. They differ only in palette and in
 * which fields carry the sender/preview text, so both are derived from `item.kind`
 * and the extras are flags.
 *
 * With four kinds the palette is a lookup (`KIND_STYLES`) rather than a ternary —
 * ten four-way ternaries is not something anyone can read. The row's CONTENT stays a
 * switch over four small components, because those four are genuinely different
 * markup and table-driving them would be worse than what it replaced.
 */
export function InboxRow({
  item,
  isFirst,
  selectionMode,
  selected,
  showKindBadge,
  companyId,
  token,
  onOpen,
  onToggleSelect,
  onToggleRead,
  onToggleComplete,
  onCall,
  callBlockedReason = null,
  isDraft = false,
}: {
  item: UnifiedItem;
  isFirst: boolean;
  selectionMode: boolean;
  selected: boolean;
  /** The unified inbox labels each row; a single-kind folder doesn't. */
  showKindBadge: boolean;
  companyId: number;
  token: string | null;
  onOpen: () => void;
  onToggleSelect: () => void;
  onToggleRead: () => void;
  onToggleComplete: () => void;
  /** Dial a number straight from the row. Absent when no support number is attached. */
  onCall?: (number: string) => void;
  /** Set while this company's line is on a call: the row's Call button is disabled. */
  callBlockedReason?: string | null;
  /**
   * This row is an unsent draft. A draft stays `kind: 'email'` on purpose — one
   * event, one id, so bulk select and the rest of the row machinery keep working —
   * so the Drafts folder passes this in rather than the row inferring it. It flips
   * the row to show RECIPIENTS instead of the sender (a draft's sender is always the
   * mailbox itself) and drops the read control, which means nothing on your own
   * unsent mail.
   */
  isDraft?: boolean;
}) {
  const style = KIND_STYLES[item.kind];
  const { isRead, isCompleted } = item.data;
  // Nothing to toggle: the server rebuilds this row as read whatever the table says, so
  // the control would flip and bounce back. See `isImplicitlyRead`.
  const readLocked = isImplicitlyRead(item);
  // A WhatsApp smart send still in the queue: not on the server yet, so it can be
  // opened (its conversation) but never selected, marked or completed.
  const queued = item.kind === 'whatsapp' && isPendingId(item.data.id);
  // The AI handles an owner's conversation: it opens, and nothing on it is marked.
  const fixed = queued || item.kind === 'support';

  return (
    <div
      className={[
        'relative flex cursor-pointer items-start gap-2.5 px-3 py-3.5 transition-colors sm:gap-3 sm:px-4',
        item.kind === 'email' ? 'group' : '',
        selectionMode && selected
          ? 'bg-teal-50/70 hover:bg-teal-50'
          : isRead ? style.hoverRead : style.hoverUnread,
        isFirst ? '' : 'border-t border-border/60',
      ].join(' ')}
      onClick={() => {
        if (!selectionMode) onOpen();
        else if (!fixed) onToggleSelect();
      }}
    >
      {/* Unread accent bar */}
      {!isRead && (
        <span
          className={`absolute left-0 top-0 bottom-0 w-[3px] rounded-l-lg ${style.accent}`}
        />
      )}
      {/* Selection checkbox */}
      {selectionMode && !fixed && (
        <div className="mt-1 shrink-0 flex items-center" onClick={(e) => e.stopPropagation()}>
          <Checkbox checked={selected} onCheckedChange={onToggleSelect} />
        </div>
      )}
      {/* Read/unread toggle dot. A draft is never unread and cannot be marked, and neither
          is an implicitly-read row (an outbound message, a call somebody answered), so both
          get a spacer instead — keeping the avatar and text aligned with every other row in
          the list. */}
      {isDraft || readLocked ? (
        <span className="mt-1 shrink-0 w-5 h-5" aria-hidden />
      ) : (
        <button
        className="mt-1 shrink-0 flex items-center justify-center w-5 h-5 rounded-full hover:bg-muted/60 transition-colors"
        title={isRead ? 'Mark as unread' : 'Mark as read'}
        onClick={(e) => {
          e.stopPropagation();
          onToggleRead();
        }}
      >
        <span
          className={[
            'w-2.5 h-2.5 rounded-full border-2 transition-colors',
            isRead ? 'bg-transparent border-muted-foreground/40' : style.dot,
            ].join(' ')}
          />
        </button>
      )}
      {/* Avatar */}
      <div
        className={[
          'shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold mt-0.5',
          style.avatar,
        ].join(' ')}
      >
        <RowAvatar item={item} isDraft={isDraft} />
      </div>
      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={[
              'text-sm truncate flex items-center gap-1.5',
              !isRead ? 'font-semibold text-foreground' : 'font-medium text-foreground/80',
            ].join(' ')}
          >
            <RowTitle item={item} isDraft={isDraft} />
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Small blue completed-check toggle. Not-complete → opens the confirm
                popup; already-complete → undoes directly (no confirm). Absent on a
                queued send, which has nothing on the server to complete. */}
            {!fixed && (
            <button
              className="shrink-0 flex items-center justify-center w-5 h-5 rounded-full hover:bg-muted/60 transition-colors"
              title={isCompleted ? 'Completed — click to undo' : 'Mark complete'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleComplete();
              }}
            >
              <CheckCircle2
                size={16}
                className={isCompleted ? 'text-blue-600 fill-blue-100' : 'text-muted-foreground/40'}
              />
            </button>
            )}
            {item.kind === 'support' && (
              <CheckCircle2
                size={16}
                aria-label="Handled by the AI"
                className="mx-0.5 text-blue-600 fill-blue-100"
              />
            )}
            {showKindBadge && (
              <Badge
                variant="outline"
                className={`text-[10px] px-1.5 py-0 font-medium ${style.badge}`}
              >
                {style.label}
              </Badge>
            )}
            <span
              className={[
                'text-xs whitespace-nowrap',
                !isRead ? 'font-semibold text-foreground' : 'text-muted-foreground',
              ].join(' ')}
            >
              {formatEmailDate(rowDate(item))}
            </span>
          </div>
        </div>

        <RowBody
          item={item}
          companyId={companyId}
          token={token}
          onCall={onCall}
          callBlockedReason={callBlockedReason}
        />
      </div>
    </div>
  );
}

function RowAvatar({ item, isDraft }: { item: UnifiedItem; isDraft?: boolean }) {
  switch (item.kind) {
    case 'email':
      return (
        <>{senderInitial(isDraft ? draftRecipients(item.data) : item.data.from)}</>
      );
    case 'chat':
      return <>{(item.data.sender[0] ?? '?').toUpperCase()}</>;
    default: {
      const { Icon } = KIND_STYLES[item.kind];
      return <Icon size={14} />;
    }
  }
}
