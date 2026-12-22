import type { EmailSummary } from '@/api/gmail';
import { stableEmailAttachmentUrl } from '@/lib/attachment-url';
import { AttachmentChip } from '@/components/Companies/AttachmentChip';

const MAX_CHIPS = 3;

interface EmailAttachmentChipsProps {
  msg: EmailSummary;
  companyId: number;
  token: string | null;
}

/**
 * Gmail-style attachment chips shown under an email's subject/snippet in the list.
 * Shows the first few, then a "+N" overflow (which just opens the email). Chip
 * clicks stop propagation so the row's own click (open/select) doesn't fire.
 */
export function EmailAttachmentChips({
  msg,
  companyId,
  token,
}: EmailAttachmentChipsProps) {
  const atts = msg.attachments ?? [];
  if (atts.length === 0) return null;
  const shown = atts.slice(0, MAX_CHIPS);
  const overflow = atts.length - shown.length;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      {shown.map((att) => (
        <AttachmentChip
          // The file's identity, not Gmail's ephemeral attachmentId, which changes on
          // every 15s inbox poll and remounted every chip in the list. Same reason the
          // urls are frozen — see lib/attachment-url.ts.
          key={`${msg.id}:${att.filename}:${att.size ?? 0}`}
          url={stableEmailAttachmentUrl(token ?? '', companyId, msg.id, att, 'inline')}
          downloadUrl={stableEmailAttachmentUrl(token ?? '', companyId, msg.id, att, 'attachment')}
          mimeType={att.mimeType}
          filename={att.filename}
        />
      ))}
      {overflow > 0 && (
        <span className="rounded-full border bg-background px-2 py-1 text-xs text-muted-foreground">
          +{overflow}
        </span>
      )}
    </div>
  );
}
