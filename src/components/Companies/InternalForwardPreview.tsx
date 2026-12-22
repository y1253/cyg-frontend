import { useAuth } from '@/context/AuthContext';
import { AttachmentPreview } from './AttachmentPreview';
import { ForwardPreviewCard } from './ForwardPreviewCard';
import { ForwardPreviewLoading } from './ForwardPreviewLoading';
import { ForwardPreviewMissing } from './ForwardPreviewMissing';
import { useInternalMessage } from '@/hooks/internal/useInternalMessage';
import { internalAttachmentUrl } from '@/api/internalMessages';

interface InternalForwardPreviewProps {
  messageId: number;
}

/**
 * What was actually sent on a forward, expanded under the banner. The card itself
 * is shared with the company mailbox's ForwardPreview; only the data source and
 * the attachment URLs differ.
 */
export function InternalForwardPreview({ messageId }: InternalForwardPreviewProps) {
  const { token } = useAuth();
  const { data: fwd, isLoading, isError } = useInternalMessage(messageId);

  if (isLoading) return <ForwardPreviewLoading />;
  if (isError || !fwd) return <ForwardPreviewMissing />;

  return (
    <ForwardPreviewCard
      from={fwd.from.name}
      to={fwd.to.map((u) => u.name).join(', ') || '—'}
      date={fwd.date}
      bodyHtml={fwd.bodyHtml}
      bodyText={fwd.bodyText}
      attachments={
        fwd.attachments.length > 0
          ? fwd.attachments.map((att) => (
              <AttachmentPreview
                key={att.id}
                url={internalAttachmentUrl(token ?? '', att.id, 'inline')}
                downloadUrl={internalAttachmentUrl(token ?? '', att.id, 'attachment')}
                mimeType={att.mimeType}
                filename={att.filename}
                size={att.size}
              />
            ))
          : undefined
      }
    />
  );
}
