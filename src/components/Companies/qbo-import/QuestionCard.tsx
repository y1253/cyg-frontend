import { useState } from 'react';
import { AlertTriangle, Bot, Check, MessageSquarePlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { SKIP, SPLIT, type ImportAction, type ImportQuestion } from '@/api/qboImport';
import { cn } from '@/lib/utils';

export function QuestionCard({
  q,
  disabled,
  send,
}: {
  q: ImportQuestion;
  disabled: boolean;
  send: (cmd: ImportAction) => Promise<void>;
}) {
  const [note, setNote] = useState(q.note ?? '');
  const [noting, setNoting] = useState(!!q.note);
  const answer = (value: string) =>
    void send({ action: 'answer', questionId: q.id, value, note: note.trim() || undefined });

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-md border p-3',
        q.answer ? 'bg-muted/30' : 'border-amber-300 bg-amber-50/40',
      )}
    >
      <div className="flex items-start gap-2">
        {q.kind === 'AI' ? (
          <Bot className="mt-0.5 size-4 shrink-0 text-violet-600" />
        ) : q.answer ? (
          <Check className="mt-0.5 size-4 shrink-0 text-teal-600" />
        ) : (
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium">{q.title}</p>
          {q.detail && <p className="text-xs text-muted-foreground">{q.detail}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 pl-6">
        {q.options.map((o) => (
          <Button
            key={o.value}
            size="sm"
            type="button"
            variant={q.answer === o.value ? 'default' : 'outline'}
            className={cn('h-auto min-h-8 flex-col items-start py-1 text-left whitespace-normal', o.value === SKIP && 'text-muted-foreground')}
            disabled={disabled}
            title={o.detail}
            onClick={() => answer(o.value)}
          >
            <span>
              {o.label}
              {q.suggested === o.value && !q.answer && (
                <Badge variant="secondary" className="ml-1.5 font-normal">
                  suggested
                </Badge>
              )}
            </span>
            {o.detail && o.value !== SPLIT && (
              <span className="text-[11px] font-normal opacity-70">{o.detail}</span>
            )}
          </Button>
        ))}
      </div>
      <div className="pl-6">
        {noting ? (
          <Textarea
            rows={2}
            value={note}
            placeholder="A note for the AI (optional) — sent with your answer"
            onChange={(e) => setNote(e.target.value)}
          />
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setNoting(true)}
          >
            <MessageSquarePlus className="size-3.5" /> Add a note
          </button>
        )}
      </div>
    </div>
  );
}
