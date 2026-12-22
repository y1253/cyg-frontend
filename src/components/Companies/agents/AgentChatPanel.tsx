import { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { AgentMessage } from '@/api/agents';
import { useAgentMessages } from '@/hooks/agents/useAgentMessages';
import { useSendAgentMessage } from '@/hooks/agents/useSendAgentMessage';
import { DictateButton } from '../DictateButton';
import { ChatBubble } from './ChatBubble';

/**
 * step12: the conversation with one agent (`AgentMessage`). Staff write here; the agent
 * answers, asks questions, reports what it did (TASK_UPDATE) and — depending on its
 * approval mode — asks before acting (APPROVAL_REQUEST, answered with Approve / Deny).
 * The company manager's chat is the "company chat".
 */
export function AgentChatPanel({
  companyId,
  agentId,
  agentName,
}: {
  companyId: number;
  agentId: number;
  agentName: string;
}) {
  const messages = useAgentMessages(companyId, agentId);
  const send = useSendAgentMessage(companyId, agentId);
  const [draft, setDraft] = useState('');
  const [answering, setAnswering] = useState<AgentMessage | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const count = messages.data?.length ?? 0;

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [count]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    // Enter submits the form even while a send is on its way (the button is disabled,
    // the key is not): a double Enter sent one text twice and started two agent runs.
    if (!body || send.isPending) return;
    send.mutate(
      { body, kind: 'MESSAGE', replyToId: answering?.id },
      {
        onSuccess: () => {
          setDraft('');
          setAnswering(null);
        },
      },
    );
  };

  const decide = (m: AgentMessage, approved: boolean) =>
    send.mutate({
      body: approved ? 'Approved' : 'Denied',
      kind: 'APPROVAL_ANSWER',
      replyToId: m.id,
      approved,
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex max-h-[28rem] min-h-40 flex-col gap-2 overflow-y-auto rounded-lg border bg-muted/30 p-3">
        {messages.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : messages.isError ? (
          <p className="text-sm text-destructive">{(messages.error as Error).message}</p>
        ) : count === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No messages yet. Write to {agentName} below — it answers here, and asks here
            before it does anything that needs your approval.
          </p>
        ) : (
          messages.data!.map((m) => (
            <ChatBubble
              key={m.id}
              message={m}
              busy={send.isPending}
              onDecide={decide}
              onAnswer={() => setAnswering(m)}
            />
          ))
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={submit} className="flex flex-col gap-2">
        {answering && (
          <div className="flex items-center justify-between gap-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">
            <span className="truncate">Answering: {answering.body}</span>
            <button
              type="button"
              aria-label="Stop answering"
              onClick={() => setAnswering(null)}
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <Textarea
            value={draft}
            rows={2}
            maxLength={20000}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder={`Write to ${agentName}…`}
          />
          {/* step11: speak instead of type (the AI dictation every composer has). Appends,
              so dictating twice adds a second sentence. */}
          <DictateButton
            disabled={send.isPending}
            onText={(text) => setDraft((d) => (d.trim() ? `${d.trim()} ${text}` : text))}
          />
          <Button type="submit" size="icon" disabled={!draft.trim() || send.isPending}>
            <Send className="size-4" />
          </Button>
        </div>
        {send.isError && (
          <p className="text-sm text-destructive">{(send.error as Error).message}</p>
        )}
      </form>
    </div>
  );
}
