import { Check, PhoneOutgoing } from 'lucide-react';
import type { UnreadFeedItem } from '@/api/gmail';
import { feedRowChrome, relativeTime, returnCallTarget } from '@/components/Layout/unread-feed';

interface FeedRowProps {
  item: UnreadFeedItem;
  onOpen: (item: UnreadFeedItem) => void;
  onMarkRead: (item: UnreadFeedItem) => void;
  onReturnCall?: (item: UnreadFeedItem) => void;
  returnCallBlocked?: (item: UnreadFeedItem) => string | null;
}

export function FeedRow({
  item,
  onOpen,
  onMarkRead,
  onReturnCall,
  returnCallBlocked,
}: FeedRowProps) {
  const chrome = feedRowChrome(item);
  const { Icon } = chrome;
  // Every call row with something to dial, not only the missed ones — see
  // `returnCallTarget`. A row with no target renders no button rather than a dead one.
  const canCall = !!onReturnCall && returnCallTarget(item) !== null;
  const callBlocked = canCall ? (returnCallBlocked?.(item) ?? null) : null;

  return (
    <li className="group relative">
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-muted/50"
      >
        <span
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${chrome.avatar}`}
        >
          <Icon size={13} />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline gap-1.5">
            <span className="truncate text-sm font-medium">{item.from}</span>
            <span className="shrink-0 truncate text-xs text-muted-foreground">
              · {item.companyName}
            </span>
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {item.title || chrome.label}
            {item.snippet && ` — ${item.snippet}`}
          </span>
        </span>

        <span className="mt-0.5 shrink-0 text-[11px] text-muted-foreground">
          {relativeTime(item.at)}
        </span>
      </button>

      {/* ⚠️ `opacity-0 … group-hover:opacity-100` with `focus-within`, NOT `hidden …
          group-hover:flex`. `hidden` takes these out of the tab order entirely, so the only
          actions on a notification row were unreachable by keyboard. The container is
          `pointer-events-none` so its empty area cannot swallow a click meant for the row
          underneath; the buttons take pointer events back. */}
      <div className="pointer-events-none absolute right-1.5 bottom-1.5 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        {canCall && (
          <button
            type="button"
            title={callBlocked ?? 'Call back'}
            aria-label={`Call back: ${item.from}`}
            disabled={!!callBlocked}
            onClick={(e) => {
              e.stopPropagation();
              onReturnCall?.(item);
            }}
            className="pointer-events-auto flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
          >
            <PhoneOutgoing size={13} />
          </button>
        )}
        {/* Per-row rather than a "mark all read" button: email read is one provider call
            per message with no batch endpoint, and chat read state is shared across staff,
            so a single click could clear other people's bells. */}
        <button
          type="button"
          title="Mark as read"
          aria-label={`Mark as read: ${item.title || chrome.label}`}
          onClick={(e) => {
            e.stopPropagation();
            onMarkRead(item);
          }}
          className="pointer-events-auto flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Check size={13} />
        </button>
      </div>
    </li>
  );
}
