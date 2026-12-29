import { Mic } from 'lucide-react';
import {
  formatVoiceDuration,
  whatsappMediaUrl,
  whatsappPreviewText,
  type WhatsAppItem,
} from '@/api/whatsapp';
import { AttachmentChip } from '@/components/Companies/AttachmentChip';
import { SendToReceipts } from '@/components/Companies/quickbooks-books/SendToReceipts';
import { VoiceTranscript } from './VoiceTranscript';

interface WhatsAppBubbleContentProps {
  message: WhatsAppItem;
  token: string | null;
  companyId: number;
}

function MediaUnavailable({ message: m }: { message: WhatsAppItem }) {
  const label = whatsappPreviewText({ type: m.type, body: null, isVoice: m.isVoice });
  return (
    <span className="italic opacity-80">
      {m.mediaStatus === 'failed' ? `${label} unavailable` : `${label} — downloading…`}
    </span>
  );
}

/** What a WhatsApp bubble holds: text, a picture, a video, a voice note or a document. */
export function WhatsAppBubbleContent({
  message: m,
  token,
  companyId,
}: WhatsAppBubbleContentProps) {
  const ready = m.mediaStatus === 'ready' && !!token;
  const caption = m.body ? <span className="whitespace-pre-wrap break-words">{m.body}</span> : null;

  switch (m.type) {
    case 'audio':
      return ready ? (
        <div className="flex min-w-[16rem] flex-col gap-1">
          <span className="flex items-center gap-1 text-xs font-medium opacity-80">
            <Mic size={12} />
            {m.isVoice ? 'Voice message' : 'Audio'}
            {m.durationSec != null && ` · ${formatVoiceDuration(m.durationSec)}`}
          </span>
          {/* The mp3 made on the server; plays in every browser, and Range makes it seekable. */}
          <audio
            controls
            preload="metadata"
            src={whatsappMediaUrl(token, m.messageId, { playback: true })}
            className="h-9 w-full"
          />
          <VoiceTranscript companyId={companyId} message={m} />
        </div>
      ) : (
        <MediaUnavailable message={m} />
      );
    case 'image':
    case 'sticker':
      return ready ? (
        <div className="flex flex-col gap-1">
          <a href={whatsappMediaUrl(token, m.messageId)} target="_blank" rel="noreferrer">
            <img
              src={whatsappMediaUrl(token, m.messageId)}
              alt={caption ? (m.body ?? '') : m.type === 'sticker' ? 'Sticker' : 'Photo'}
              loading="lazy"
              decoding="async"
              className={m.type === 'sticker' ? 'h-32 w-32 object-contain' : 'max-h-72 rounded-lg'}
            />
          </a>
          {m.type === 'image' && (
            <SendToReceipts
              companyId={companyId}
              source={{ kind: 'whatsapp_media', messageId: m.messageId }}
              mimeType={m.mimeType ?? ''}
              filename={m.filename ?? ''}
            />
          )}
          {caption}
        </div>
      ) : (
        <MediaUnavailable message={m} />
      );
    case 'video':
      return ready ? (
        <div className="flex flex-col gap-1">
          <video
            controls
            preload="metadata"
            src={whatsappMediaUrl(token, m.messageId)}
            className="max-h-72 rounded-lg"
          />
          {caption}
        </div>
      ) : (
        <MediaUnavailable message={m} />
      );
    case 'document':
      return ready ? (
        <div className="flex flex-col gap-1">
          <AttachmentChip
            url={whatsappMediaUrl(token, m.messageId)}
            downloadUrl={whatsappMediaUrl(token, m.messageId, { download: true })}
            mimeType={m.mimeType ?? 'application/octet-stream'}
            filename={m.filename ?? 'Document'}
          />
          <SendToReceipts
            companyId={companyId}
            source={{ kind: 'whatsapp_media', messageId: m.messageId }}
            mimeType={m.mimeType ?? ''}
            filename={m.filename ?? ''}
          />
          {caption}
        </div>
      ) : (
        <MediaUnavailable message={m} />
      );
    default:
      return (
        <span className={m.body ? 'whitespace-pre-wrap break-words' : 'italic opacity-80'}>
          {whatsappPreviewText(m)}
        </span>
      );
  }
}
