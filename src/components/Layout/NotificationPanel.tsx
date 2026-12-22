import { BellOff, type LucideIcon } from 'lucide-react';
import type { UnreadFeedItem } from '@/api/gmail';
import { EmptyState } from './notification-panel/EmptyState';
import { FeedRow } from './notification-panel/FeedRow';
import { Footer } from './notification-panel/Footer';

interface NotificationPanelProps {
  items: UnreadFeedItem[];
  isLoading: boolean;
  truncated: boolean;
  failed: { companyId: number; companyName: string }[];
  onOpen: (item: UnreadFeedItem) => void;
  onMarkRead: (item: UnreadFeedItem) => void;
  /**
   * Ring the caller back, straight from the row.
   *
   * Optional, and absent means the button is not rendered at all — so a surface that has
   * no softphone in scope simply does not offer it, rather than offering a dead control.
   */
  onReturnCall?: (item: UnreadFeedItem) => void;
  /** Why this row cannot be dialled right now, if it cannot. */
  returnCallBlocked?: (item: UnreadFeedItem) => string | null;
  /**
   * The empty state, overridable so a filtered view of this same feed does not claim
   * the whole inbox is clear. Defaulted to the bell's own wording, so the bell renders
   * byte-identically to before these existed.
   */
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyBody?: string;
  /**
   * An extra footer line, and the empty state's replacement when there is nothing to
   * list. A filtered view can know its number exceeds the rows it has — saying so is
   * the same rule the `failed` line follows: never imply an inbox you cannot prove.
   */
  note?: string;
}

/**
 * The unread list under the bell.
 *
 * Flat and newest-first rather than grouped by company: most companies contribute one or
 * two rows, so group headers would routinely be taller than their own contents. Company
 * identity lives on the row instead.
 *
 * Everything here is unread by definition, so there is no read/unread styling to carry —
 * a row leaving the list IS the feedback for reading it.
 */
export function NotificationPanel({
  items,
  isLoading,
  truncated,
  failed,
  onOpen,
  onMarkRead,
  onReturnCall,
  returnCallBlocked,
  emptyIcon = BellOff,
  emptyTitle = "You're all caught up",
  emptyBody = 'New messages for your companies show up here.',
  note,
}: NotificationPanelProps) {
  return (
    <div className="flex max-h-[70vh] flex-col">
      <div className="flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <EmptyState
            isLoading={isLoading}
            Icon={emptyIcon}
            title={emptyTitle}
            body={note ?? emptyBody}
          />
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <FeedRow
                // Keyed on company AND id: a provider id is unique within its own
                // mailbox, not across every mailbox in the list.
                key={`${item.companyId}|${item.id}`}
                item={item}
                onOpen={onOpen}
                onMarkRead={onMarkRead}
                onReturnCall={onReturnCall}
                returnCallBlocked={returnCallBlocked}
              />
            ))}
          </ul>
        )}
      </div>

      <Footer
        count={items.length}
        truncated={truncated}
        failed={failed}
        // Already shown as the empty state's body in that case — repeating it under an
        // empty panel would say the same sentence twice.
        note={items.length > 0 ? note : undefined}
      />
    </div>
  );
}
