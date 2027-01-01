import { SUPPORT_CHANNEL_LABEL, type SupportConversation } from '@/api/aiSupport';

type Row = Pick<
  SupportConversation,
  'channel' | 'direction' | 'preview' | 'subject' | 'failed'
>;

export function SupportRowBody({ row }: { row: Row }) {
  return (
    <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
      <span className="shrink-0">{SUPPORT_CHANNEL_LABEL[row.channel]} ·</span>
      {row.direction === 'OUT' && <span className="shrink-0 text-muted-foreground/70">AI:</span>}
      <span className="truncate">{row.preview || row.subject || 'Attachment'}</span>
      {row.failed && <span className="shrink-0 text-destructive">· not delivered</span>}
    </span>
  );
}
