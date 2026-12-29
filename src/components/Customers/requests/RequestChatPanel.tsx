import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import type { RequestChatMessage } from '@/api/featureRequests';
import { ChatComposer } from '@/components/Requests/ChatComposer';
import { ChatMessages, type ChatBubble } from '@/components/Requests/ChatMessages';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { KEY } from '@/hooks/feature-requests/featureRequests';
import { useRequestChat } from '@/hooks/feature-requests/useRequestChat';
import { useSendRequestChat } from '@/hooks/feature-requests/useSendRequestChat';

interface RequestChatPanelProps {
  linkId: number;
  askerName: string;
  /** A customer is texted / emailed; a staff member gets an internal message. */
  isCustomer: boolean;
  focus?: boolean;
}

function deliveryOf(m: RequestChatMessage, isCustomer: boolean): ChatBubble['note'] {
  if (m.direction !== 'OUT') return null;
  if (m.notifyError) return { text: `Not delivered: ${m.notifyError}`, error: true };
  if (m.askerReadAt) return { text: `Seen ${fmtDateTime(m.askerReadAt)}` };
  if (!isCustomer) return { text: 'Sent as an internal message' };
  return { text: m.notifiedAt ? `Texted / emailed ${fmtDateTime(m.notifiedAt)}` : 'Sending within a minute…' };
}

/**
 * step11 (2026-12-28): an admin's PRIVATE chat with one person who asked — beside the
 * broadcast comments. Opening it marks their replies read (the badge drops).
 */
export function RequestChatPanel({ linkId, askerName, isCustomer, focus }: RequestChatPanelProps) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, dataUpdatedAt } = useRequestChat(linkId, true);
  const send = useSendRequestChat(linkId);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // Reading marked their replies read on the server: refresh the counts once.
  useEffect(() => {
    if (dataUpdatedAt) void queryClient.invalidateQueries({ queryKey: [...KEY, 'open-count'] });
  }, [dataUpdatedAt, queryClient]);

  useEffect(() => {
    if (!focus) return;
    boxRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    inputRef.current?.focus();
  }, [focus]);

  const bubbles: ChatBubble[] = (data?.messages ?? []).map((m) => ({
    id: m.id,
    mine: m.direction === 'OUT',
    who: m.direction === 'OUT' ? (m.author?.name ?? 'Team') : askerName,
    text: m.text,
    createdAt: m.createdAt,
    note: deliveryOf(m, isCustomer),
  }));

  return (
    <div ref={boxRef} className="mt-1.5 rounded-lg border border-teal-100 bg-teal-50/40 px-3 py-2">
      <p className="flex items-center gap-1.5 text-xs font-medium text-teal-800">
        <Lock className="size-3.5" />
        Private chat with {askerName}
        <span className="font-normal text-muted-foreground">— only they see it</span>
      </p>
      {isError && <p className="mt-1 text-xs text-destructive">Could not load the chat.</p>}
      {isLoading ? (
        <div className="mt-1 h-10 animate-pulse rounded bg-muted" />
      ) : (
        <ChatMessages messages={bubbles} empty="No messages yet. Write to them below." />
      )}
      <ChatComposer
        inputRef={inputRef}
        placeholder={
          isCustomer
            ? `Write to ${askerName} — texted or emailed with a link to reply`
            : `Write to ${askerName} — sent as an internal message`
        }
        pending={send.isPending}
        error={send.isError ? send.error.message : null}
        onSend={(text, done) => send.mutate(text, { onSuccess: done })}
      />
    </div>
  );
}
