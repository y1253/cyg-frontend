import { Mic, Paperclip } from 'lucide-react';
import {
  formatVoiceDuration,
  whatsappPreviewText,
  type WhatsAppItem,
} from '@/api/whatsapp';
import { outboxLabel } from '@/components/Companies/communications/pending-sends';
import { CallBackButton } from './CallBackButton';

interface WhatsAppRowBodyProps {
  msg: WhatsAppItem;
  isRead: boolean;
  onCall?: (number: string) => void;
  callBlockedReason: string | null;
}

export function WhatsAppRowBody({
  msg,
  isRead,
  onCall,
  callBlockedReason,
}: WhatsAppRowBodyProps) {
  const isAudio = msg.type === 'audio';
  return (
    <div className="flex items-center justify-between gap-2">
      <span
        className={[
          'text-xs truncate flex items-center gap-1 min-w-0',
          !isRead ? 'font-medium text-foreground/80' : 'text-muted-foreground',
        ].join(' ')}
      >
        {msg.direction === 'outbound' && (
          <span className="shrink-0 text-muted-foreground/70">You:</span>
        )}
        {msg.outboxStatus && (
          <span
            className={[
              'shrink-0 rounded px-1 py-px text-[10px] font-medium',
              msg.outboxStatus === 'FAILED'
                ? 'bg-red-50 text-red-700'
                : 'bg-amber-50 text-amber-700',
            ].join(' ')}
            title={msg.outboxError ?? undefined}
          >
            {outboxLabel(msg.outboxStatus)}
          </span>
        )}
        {isAudio ? (
          <Mic size={11} className="shrink-0 text-emerald-600" />
        ) : (
          msg.hasMedia && <Paperclip size={11} className="shrink-0" />
        )}
        <span className="truncate">
          {whatsappPreviewText(msg)}
          {isAudio && msg.durationSec != null && ` · ${formatVoiceDuration(msg.durationSec)}`}
        </span>
      </span>
      {/* A WhatsApp id is a phone number, so the company line can call it back. */}
      <CallBackButton
        number={`+${msg.peer}`}
        onCall={onCall}
        blockedReason={callBlockedReason}
      />
    </div>
  );
}
