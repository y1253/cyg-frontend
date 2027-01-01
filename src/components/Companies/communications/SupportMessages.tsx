import { Loader2, Paperclip, PhoneCall } from 'lucide-react';
import type { SupportMessage } from '@/api/aiSupport';
import { Button } from '@/components/ui/button';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { useOpenSupportFile } from '@/hooks/ai-support/useOpenSupportFile';
import { useSupportMessages } from '@/hooks/ai-support/useSupportMessages';
import { cn } from '@/lib/utils';
import { formatBytes } from '../message-utils';
import { duration } from './inbox-row/inbox-row-utils';

/** What the owner and the AI said to each other, with the files. Read only: the AI answers. */
export function SupportMessages({
  companyId,
  conversationId,
}: {
  companyId: number;
  conversationId: number;
}) {
  const q = useSupportMessages(companyId, conversationId);
  const messages = [...(q.data?.pages ?? [])].reverse().flatMap((p) => p.items);

  if (q.isLoading)
    return <Loader2 className="mx-auto my-10 size-5 animate-spin text-muted-foreground" />;
  if (q.isError && !messages.length)
    return <p className="text-sm text-destructive">{(q.error as Error).message}</p>;
  return (
    <div className="flex flex-col gap-3">
      {q.hasNextPage && (
        <Button
          variant="outline"
          size="sm"
          className="self-center"
          disabled={q.isFetchingNextPage}
          onClick={() => void q.fetchNextPage()}
        >
          {q.isFetchingNextPage && <Loader2 className="animate-spin" />} Load older messages
        </Button>
      )}
      {messages.map((m) => (
        <Message key={m.id} m={m} companyId={companyId} />
      ))}
    </div>
  );
}

function Message({ m, companyId }: { m: SupportMessage; companyId: number }) {
  const ai = m.direction === 'OUT';
  const call = m.kind === 'CALL';
  return (
    <div
      className={cn('flex flex-col gap-1', call ? 'items-stretch' : ai ? 'items-end' : 'items-start')}
    >
      <div
        className={cn(
          'flex flex-col gap-2 rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-line',
          call
            ? 'border bg-card'
            : ai
              ? 'max-w-[85%] bg-indigo-600 text-white'
              : 'max-w-[85%] bg-muted',
        )}
      >
        {call && (
          <span className="flex items-center gap-1.5 font-medium">
            <PhoneCall className="size-4 text-green-700" /> The owner called the AI
            {m.durationSec !== null && ` · ${duration(m.durationSec)}`}
          </span>
        )}
        {m.subject && <span className="font-medium">{m.subject}</span>}
        {m.body || (call ? 'Nothing was said.' : !m.files.length && '(no text)')}
        {m.files.map((f) => (
          <FileChip key={f.id} companyId={companyId} file={f} />
        ))}
      </div>
      <span className="text-[11px] text-muted-foreground">
        {call ? '' : ai ? (m.kind === 'ALERT' ? 'AI · new bank transactions · ' : 'AI · ') : 'Owner · '}
        {fmtDateTime(m.createdAt)}
        {m.status === 'SENDING' && ' · sending…'}
      </span>
      {m.status === 'FAILED' && (
        <span className="text-xs text-destructive">Not delivered: {m.error}</span>
      )}
    </div>
  );
}

function FileChip({
  companyId,
  file,
}: {
  companyId: number;
  file: SupportMessage['files'][number];
}) {
  const open = useOpenSupportFile(companyId);
  return (
    <span className="flex flex-col gap-1">
      <button
        type="button"
        disabled={open.isPending}
        className="flex max-w-full items-center gap-1.5 self-start rounded-md border bg-background px-2 py-1 text-xs text-foreground hover:bg-muted"
        onClick={() => open.mutate(file.id)}
      >
        {open.isPending ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin" />
        ) : (
          <Paperclip className="size-3.5 shrink-0" />
        )}
        <span className="truncate">{file.filename}</span>
        <span className="shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
      </button>
      {open.isError && (
        <span className="text-xs text-destructive">{(open.error as Error).message}</span>
      )}
    </span>
  );
}
