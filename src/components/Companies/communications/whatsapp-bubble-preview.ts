import type { WhatsAppItem } from '@/api/whatsapp';

/** A one-line stand-in for a message with no text of its own (the quoted-reply strip). */
export function whatsappBubblePreview(m: WhatsAppItem): string {
  if (m.isVoice) return 'Voice message';
  if (m.hasMedia) return m.filename ?? 'Attachment';
  return '(no text)';
}
