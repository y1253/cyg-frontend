import { Forward } from 'lucide-react';
import type { EmailSummary } from '@/api/gmail';
import { EmailAttachmentChips } from './EmailAttachmentChips';

interface EmailRowBodyProps {
  msg: EmailSummary;
  companyId: number;
  token: string | null;
  isRead: boolean;
}

export function EmailRowBody({
  msg,
  companyId,
  token,
  isRead,
}: EmailRowBodyProps) {
  return (
    <>
      <span
        className={[
          'text-sm flex items-center gap-1.5 min-w-0',
          !isRead ? 'font-semibold' : 'text-foreground/80',
        ].join(' ')}
      >
        {msg.isForwarded && (
          <span title="You forwarded this message" className="shrink-0 inline-flex text-teal-600">
            <Forward size={13} />
          </span>
        )}
        <span className="truncate">{msg.subject || '(no subject)'}</span>
      </span>
      <span className="text-xs text-muted-foreground truncate">{msg.snippet}</span>
      <EmailAttachmentChips msg={msg} companyId={companyId} token={token} />
    </>
  );
}
