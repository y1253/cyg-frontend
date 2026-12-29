import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Lock } from 'lucide-react';
import type { StaffRequest } from '@/api/staffRequests';
import { STAFF_REQUESTS_KEY } from '@/hooks/feature-requests/staffRequests';
import { useSendStaffRequestChat, useStaffRequestChat } from '@/hooks/feature-requests/useStaffRequestChat';
import { ChatComposer } from './ChatComposer';
import { ChatMessages } from './ChatMessages';

interface StaffRequestChatProps {
  request: StaffRequest;
  initiallyOpen: boolean;
}

/**
 * step11 (2026-12-28): the staff asker's PRIVATE chat with the admins on a request they
 * reported — "still not working" goes only to the team. Opening it marks the team's messages seen.
 */
export function StaffRequestChat({ request: r, initiallyOpen }: StaffRequestChatProps) {
  const [open, setOpen] = useState(initiallyOpen);
  const queryClient = useQueryClient();
  const { data = [], isLoading, isError, dataUpdatedAt } = useStaffRequestChat(r.id, open);
  const send = useSendStaffRequestChat(r.id);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Opening marked the team's messages seen: refresh the unread counts on the cards.
  useEffect(() => {
    if (dataUpdatedAt && r.chatUnread > 0) void queryClient.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY });
  }, [dataUpdatedAt, r.chatUnread, queryClient]);

  useEffect(() => {
    if (initiallyOpen) inputRef.current?.focus();
  }, [initiallyOpen]);

  return (
    <div className="mt-2 rounded-lg border border-teal-100 bg-teal-50/40 px-3 py-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1.5 text-left text-xs font-medium text-teal-800"
      >
        {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        <Lock className="size-3.5" />
        Talk to the team privately
        {r.chatCount > 0 && <span className="font-normal text-muted-foreground">({r.chatCount})</span>}
        {r.chatUnread > 0 && (
          <span className="rounded-full bg-teal-600 px-1.5 text-[10px] text-white">{r.chatUnread} new</span>
        )}
      </button>
      {open && (
        <>
          {isError && <p className="mt-1 text-xs text-destructive">Could not load the chat.</p>}
          {isLoading ? (
            <div className="mt-1 h-10 animate-pulse rounded bg-muted" />
          ) : (
            <ChatMessages
              messages={data.map((m) => ({
                id: m.id,
                mine: m.direction === 'IN',
                who: m.direction === 'IN' ? 'You' : (m.author?.name ?? 'The team'),
                text: m.text,
                createdAt: m.createdAt,
              }))}
              empty="Still not working, or something to add? Only the team sees what you write here."
            />
          )}
          <ChatComposer
            inputRef={inputRef}
            placeholder="Write to the team"
            pending={send.isPending}
            error={send.isError ? send.error.message : null}
            onSend={(text, done) => send.mutate(text, { onSuccess: done })}
          />
        </>
      )}
    </div>
  );
}
