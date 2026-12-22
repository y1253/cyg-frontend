import { Bot, Check, CircleHelp, ListChecks, ShieldQuestion, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AgentMessage } from '@/api/agents';
import { cn } from '@/lib/utils';

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ChatBubble({
  message: m,
  busy,
  onDecide,
  onAnswer,
}: {
  message: AgentMessage;
  busy: boolean;
  onDecide: (m: AgentMessage, approved: boolean) => void;
  onAnswer: () => void;
}) {
  const fromStaff = m.direction === 'TO_AGENT';

  if (m.kind === 'TASK_UPDATE') {
    return (
      <div className="flex items-start gap-2 text-xs text-muted-foreground">
        <ListChecks className="mt-0.5 size-3.5 shrink-0 text-[#3BBFB4]" />
        <span className="whitespace-pre-wrap">{m.body}</span>
        <span className="ml-auto shrink-0">{fmtTime(m.createdAt)}</span>
      </div>
    );
  }

  const isApproval = m.kind === 'APPROVAL_REQUEST';
  const isQuestion = m.kind === 'QUESTION';
  const open = (isApproval || isQuestion) && !m.answeredAt;

  return (
    <div className={cn('flex', fromStaff ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-lg px-3 py-2 text-sm shadow-sm',
          fromStaff
            ? 'bg-[#3BBFB4] text-white'
            : isApproval
              ? 'border border-amber-300 bg-amber-50'
              : isQuestion
                ? 'border border-sky-300 bg-sky-50'
                : 'bg-background',
        )}
      >
        {!fromStaff && (isApproval || isQuestion) && (
          <div
            className={cn(
              'mb-1 flex items-center gap-1 text-xs font-semibold',
              isApproval ? 'text-amber-800' : 'text-sky-800',
            )}
          >
            {isApproval ? (
              <ShieldQuestion className="size-3.5" />
            ) : (
              <CircleHelp className="size-3.5" />
            )}
            {isApproval ? 'Asks for approval' : 'Question'}
          </div>
        )}
        {!fromStaff && !isApproval && !isQuestion && (
          <Bot className="mb-1 size-3.5 text-[#3BBFB4]" />
        )}
        {/* step2.md (2026-11-05): every staff line names who wrote it. */}
        {fromStaff && m.userName && (
          <p className="mb-0.5 text-xs font-semibold text-white/90">{m.userName}</p>
        )}
        <p className="whitespace-pre-wrap break-words">{m.body}</p>

        {isApproval && open && (
          <div className="mt-2 flex gap-2">
            <Button size="sm" disabled={busy} onClick={() => onDecide(m, true)}>
              <Check className="mr-1 size-3.5" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onDecide(m, false)}
            >
              <X className="mr-1 size-3.5" />
              Deny
            </Button>
          </div>
        )}
        {isApproval && !open && m.approved !== null && (
          <p
            className={cn(
              'mt-1 text-xs font-medium',
              m.approved ? 'text-emerald-700' : 'text-destructive',
            )}
          >
            {m.approved ? 'Approved' : 'Denied'}
          </p>
        )}
        {isQuestion && open && (
          <Button size="sm" variant="outline" className="mt-2" onClick={onAnswer}>
            Answer
          </Button>
        )}

        <p
          className={cn(
            'mt-1 text-[10px]',
            fromStaff ? 'text-white/80' : 'text-muted-foreground',
          )}
        >
          {fmtTime(m.createdAt)}
        </p>
      </div>
    </div>
  );
}
