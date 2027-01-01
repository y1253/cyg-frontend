import { ArrowLeft } from 'lucide-react';
import { SUPPORT_CHANNEL_LABEL, type SupportConversation } from '@/api/aiSupport';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StickyCommsBar } from './StickyCommsBar';
import { SupportMessages } from './SupportMessages';
import { KIND_STYLES, supportPeer } from './types';

/** An owner's conversation with the AI: no reply box and nothing to complete, the AI handles it. */
export function SupportThreadView({
  companyId,
  conversationId,
  row,
  onClose,
}: {
  companyId: number;
  conversationId: number;
  row: SupportConversation | null;
  onClose: () => void;
}) {
  const style = KIND_STYLES.support;
  return (
    <div className="flex flex-col gap-4">
      <StickyCommsBar className="flex flex-wrap items-center gap-2 border-b pb-2">
        <Button size="sm" variant="ghost" onClick={onClose} className="gap-1">
          <ArrowLeft size={14} /> Back
        </Button>
        <Badge variant="outline" className={`gap-1 ${style.badge}`}>
          <style.Icon size={11} /> {style.label}
        </Badge>
        {row && (
          <span className="min-w-0 text-sm break-words">
            <span className="font-medium">{supportPeer(row)}</span>
            <span className="text-muted-foreground"> · {SUPPORT_CHANNEL_LABEL[row.channel]}</span>
          </span>
        )}
      </StickyCommsBar>
      <p className="text-xs text-muted-foreground">
        The owner talks with the AI here. It answers by itself, so there is nothing to reply to or
        complete.
      </p>
      <SupportMessages companyId={companyId} conversationId={conversationId} />
    </div>
  );
}
