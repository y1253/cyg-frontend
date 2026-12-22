import { Paperclip } from 'lucide-react';
import type { SmsItem } from '@/api/phone';
import { CallBackButton } from './CallBackButton';

interface SmsRowBodyProps {
  msg: SmsItem;
  isRead: boolean;
  onCall?: (number: string) => void;
  callBlockedReason: string | null;
}

export function SmsRowBody({
  msg,
  isRead,
  onCall,
  callBlockedReason,
}: SmsRowBodyProps) {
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
        {msg.numMedia > 0 && <Paperclip size={11} className="shrink-0" />}
        <span className="truncate">
          {msg.body || (msg.numMedia > 0 ? 'Attachment' : '(no text)')}
        </span>
      </span>
      <CallBackButton
        number={msg.counterparty}
        onCall={onCall}
        blockedReason={callBlockedReason}
      />
    </div>
  );
}
