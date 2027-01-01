import type { EmailSummary } from '@/api/gmail';
import { formatE164 } from '@/lib/phone';
import type { UnifiedItem } from '@/components/Companies/communications/types';

/** `131` -> `2m 11s`. Seconds alone stop being readable past a minute. */
export function duration(totalSec: number): string {
  if (totalSec <= 0) return '0s';
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

/** The timestamp field differs per channel; `getItemTimestamp` covers the sort key. */
export function rowDate(item: UnifiedItem): string {
  switch (item.kind) {
    case 'email':
      return item.data.date;
    case 'chat':
      return item.data.createTime;
    case 'support':
      return item.data.lastMessageAt;
    default:
      return item.data.at;
  }
}

/**
 * Who a draft is addressed to, or ''.
 *
 * Every draft in the folder shares one `from` — the mailbox — so without this the
 * list reads as the user's own address repeated and no row is distinguishable from
 * any other.
 */
export function draftRecipients(msg: EmailSummary): string {
  return (msg.to ?? '').trim();
}

/**
 * Who a call or text row is with: the saved contact's name, else the number.
 *
 * One helper for both kinds so they can never disagree — the row, the detail view and
 * the notification bell all name the same person the same way. The NUMBER is still what
 * `CallBackButton` and the SMS thread key off; this is presentation only.
 */
export function peerLabel(data: { counterparty: string; counterpartyName?: string | null }) {
  return (
    data.counterpartyName || formatE164(data.counterparty) || 'Unknown number'
  );
}
