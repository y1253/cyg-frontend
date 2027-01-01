import { PhoneIncoming, PhoneOutgoing, PhoneMissed, Voicemail } from 'lucide-react';
import type { CallItem } from '@/api/phone';
import { whatsappPeerLabel } from '@/api/whatsapp';
import { displayName } from '@/components/Companies/message-utils';
import {
  isAlarmingOutcome,
  KIND_STYLES,
  supportPeer,
  type UnifiedItem,
} from '@/components/Companies/communications/types';
import { draftRecipients, peerLabel } from './inbox-row-utils';

interface RowTitleProps {
  item: UnifiedItem;
  isDraft?: boolean;
}

export function RowTitle({ item, isDraft }: RowTitleProps) {
  switch (item.kind) {
    case 'email': {
      if (isDraft) {
        const to = draftRecipients(item.data);
        return to ? (
          <>{displayName(to)}</>
        ) : (
          <span className="italic text-muted-foreground">(no recipients)</span>
        );
      }
      return <>{displayName(item.data.from)}</>;
    }
    case 'chat':
      return (
        <>
          <KIND_STYLES.chat.Icon size={11} className="text-purple-500 shrink-0" />
          {item.data.sender}
        </>
      );
    case 'call':
      return (
        <>
          <CallDirectionIcon item={item.data} />
          {peerLabel(item.data)}
        </>
      );
    case 'sms':
      return (
        <>
          <KIND_STYLES.sms.Icon size={11} className="text-amber-500 shrink-0" />
          {peerLabel(item.data)}
        </>
      );
    case 'support':
      return <>{supportPeer(item.data)}</>;
    case 'whatsapp':
      return (
        <>
          <KIND_STYLES.whatsapp.Icon size={11} className="text-emerald-600 shrink-0" />
          {whatsappPeerLabel(item.data)}
        </>
      );
  }
}

/**
 * The "comma icon" for incoming / outgoing / missed, per the spec.
 *
 * Missed is red and checked first: it is the only one of the three that means
 * somebody still has to do something.
 */
function CallDirectionIcon({ item }: { item: CallItem }) {
  // Before the missed branch, because every voicemail is ALSO a miss — that is how it is
  // derived. Checked second and this is dead code.
  if (item.hasVoicemail) {
    return <Voicemail size={15} strokeWidth={2.25} className="text-red-500 shrink-0" />;
  }
  // ⚠️ Direction BEFORE outcome for outbound. A missed-call glyph depicts a call coming
  // IN, so putting it on a call the agent placed is simply the wrong picture — and the
  // card already says "Outgoing" two lines up, which it then contradicted.
  if (isAlarmingOutcome(item.outcome, item.direction)) {
    return <PhoneMissed size={15} strokeWidth={2.25} className="text-red-500 shrink-0" />;
  }
  const tone =
    item.outcome === 'missed' || item.outcome === 'failed'
      ? 'text-muted-foreground'
      : 'text-green-600';
  // ⚠️ 15px with a heavier stroke, not 11. These four glyphs differ ONLY in which way a
  // small arrow points, and at 11px hairline that distinction was not legible at a
  // glance — which is the only job the icon has on a row that already says the rest in
  // words.
  return item.direction === 'inbound' ? (
    <PhoneIncoming size={15} strokeWidth={2.25} className={`${tone} shrink-0`} />
  ) : (
    <PhoneOutgoing size={15} strokeWidth={2.25} className={`${tone} shrink-0`} />
  );
}
