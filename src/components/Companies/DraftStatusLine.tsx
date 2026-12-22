import type { DraftStatus } from '@/hooks/gmail/useProviderDraft';

interface DraftStatusLineProps {
  status: DraftStatus;
  lastSavedAt: number | null;
}

/**
 * "Saving… / Saved" for a provider-backed draft.
 *
 * Worth the few lines: the feature was reported as "drafts are not being saved" while
 * it was in fact saving correctly, because nothing on screen ever said so.
 */
export function DraftStatusLine({ status, lastSavedAt }: DraftStatusLineProps) {
  if (status === 'saving') {
    return <span className="text-xs text-muted-foreground">Saving…</span>;
  }
  if (status === 'error') {
    // Not "failed": the text is still in the composer and the next change retries.
    return <span className="text-xs text-amber-600">Couldn't save — retrying</span>;
  }
  if (status === 'saved' || lastSavedAt) {
    return <span className="text-xs text-muted-foreground">Saved to Drafts</span>;
  }
  return null;
}
