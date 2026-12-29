import { smsMediaUrl, type SmsMedia } from '@/api/phone';
import { AttachmentChip } from '@/components/Companies/AttachmentChip';
import { SendToReceipts } from '@/components/Companies/quickbooks-books/SendToReceipts';

interface SmsAttachmentProps {
  companyId: number;
  media: SmsMedia;
  messageSid: string;
}

/**
 * One MMS attachment.
 *
 * Images render inline, because that is what the message IS — a text with a photo in it
 * reading "(1 attachment)" is the bug this replaces. Everything else (a clip, a vCard) gets
 * the same chip the email and WhatsApp threads use, so a sender's odd file type degrades to
 * a download rather than a broken element.
 *
 * The URL is our own proxy, never SignalWire's: the provider serves message media with no
 * authentication at all, so its URL is a permanent public link to a client's photo.
 */
export function SmsAttachment({
  companyId,
  media,
  messageSid,
}: SmsAttachmentProps) {
  const url = smsMediaUrl(media, messageSid);
  const download = smsMediaUrl(media, messageSid, { download: true });

  const send = (
    <SendToReceipts
      companyId={companyId}
      source={{ kind: 'sms_media', messageSid, mediaSid: media.sid, token: media.token }}
      mimeType={media.contentType}
    />
  );

  if (media.contentType.startsWith('image/')) {
    return (
      <div className="flex flex-col items-start">
      <a href={url} target="_blank" rel="noreferrer" className="block">
        <img
          src={url}
          alt="Attachment"
          loading="lazy"
          className="max-h-64 w-auto max-w-full rounded-lg object-contain"
        />
      </a>
        {send}
      </div>
    );
  }
  if (media.contentType.startsWith('audio/')) {
    return <audio controls src={url} className="max-w-full" />;
  }
  if (media.contentType.startsWith('video/')) {
    return <video controls src={url} className="max-h-64 max-w-full rounded-lg" />;
  }
  return (
    <div className="flex flex-col items-start">
      <AttachmentChip
        url={url}
        downloadUrl={download}
        mimeType={media.contentType}
        filename={`attachment${extensionHint(media.contentType)}`}
      />
      {send}
    </div>
  );
}

/** A friendly-looking suffix for a chip's label; the real name is the server's business. */
function extensionHint(contentType: string): string {
  const base = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
  if (base === 'text/vcard' || base === 'text/x-vcard') return '.vcf';
  if (base === 'application/pdf') return '.pdf';
  return '';
}
