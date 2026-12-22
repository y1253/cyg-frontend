import { useState } from 'react';
import { Bot, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { type ImportAction, type ImportSnapshot } from '@/api/qboImport';
import { cn } from '@/lib/utils';

export function AiPanel({
  s,
  sending,
  send,
}: {
  s: ImportSnapshot;
  sending: boolean;
  send: (cmd: ImportAction) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const submit = () => {
    const t = text.trim();
    if (!t) return;
    void send({ action: 'message', text: t });
    setText('');
  };
  return (
    <section className="flex flex-col gap-2 rounded-md border border-violet-200 bg-violet-50/40 p-3">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Bot className="size-4 text-violet-600" /> AI check
        {s.aiBusy && (
          <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
            <Loader2 className="size-3 animate-spin" /> checking…
          </span>
        )}
      </div>
      {s.aiChanges.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-violet-900">The AI changed:</p>
          <ul className="list-disc pl-5 text-xs text-violet-900">
            {s.aiChanges.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}
      {s.chat.length > 0 && (
        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
          {s.chat.map((m, i) => (
            <p
              key={i}
              className={cn(
                'rounded-md px-2 py-1 text-sm whitespace-pre-wrap',
                m.from === 'ai' ? 'bg-white' : 'self-end bg-teal-600 text-white',
              )}
            >
              {m.text}
            </p>
          ))}
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input
          value={text}
          placeholder='Tell the AI — e.g. "Costco is always Office Supplies"'
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" size="icon" disabled={sending || !text.trim()} title="Send">
          <Send className="size-4" />
        </Button>
      </form>
    </section>
  );
}
