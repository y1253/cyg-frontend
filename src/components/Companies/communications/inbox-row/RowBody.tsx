import { Paperclip } from 'lucide-react';
import type { ChatInboxMessage } from '@/api/gmail';
import type { UnifiedItem } from '@/components/Companies/communications/types';
import { EmailRowBody } from './EmailRowBody';
import { CallRowBody } from './CallRowBody';
import { SmsRowBody } from './SmsRowBody';
import { SupportRowBody } from './SupportRowBody';
import { WhatsAppRowBody } from './WhatsAppRowBody';

interface RowBodyProps {
  item: UnifiedItem;
  companyId: number;
  token: string | null;
  onCall?: (number: string) => void;
  callBlockedReason: string | null;
}

export function RowBody({
  item,
  companyId,
  token,
  onCall,
  callBlockedReason,
}: RowBodyProps) {
  const isRead = item.data.isRead;

  switch (item.kind) {
    case 'email':
      return <EmailRowBody msg={item.data} companyId={companyId} token={token} isRead={isRead} />;
    case 'chat':
      return <ChatRowBody msg={item.data} isRead={isRead} />;
    case 'call':
      return (
        <CallRowBody
          call={item.data}
          onCall={onCall}
          callBlockedReason={callBlockedReason}
        />
      );
    case 'sms':
      return (
        <SmsRowBody
          msg={item.data}
          isRead={isRead}
          onCall={onCall}
          callBlockedReason={callBlockedReason}
        />
      );
    case 'support':
      return <SupportRowBody row={item.data} />;
    case 'whatsapp':
      return (
        <WhatsAppRowBody
          msg={item.data}
          isRead={isRead}
          onCall={onCall}
          callBlockedReason={callBlockedReason}
        />
      );
  }
}

function ChatRowBody({ msg, isRead }: { msg: ChatInboxMessage; isRead: boolean }) {
  return (
    <>
      <span className="text-xs font-medium text-muted-foreground truncate">
        {msg.spaceName}
      </span>
      <span
        className={[
          'text-xs truncate flex items-center gap-1',
          !isRead ? 'font-medium text-foreground/80' : 'text-muted-foreground',
        ].join(' ')}
      >
        {msg.hasAttachments && <Paperclip size={11} className="shrink-0" />}
        {msg.text || (msg.hasAttachments ? 'Attachment' : '(no text)')}
      </span>
    </>
  );
}
