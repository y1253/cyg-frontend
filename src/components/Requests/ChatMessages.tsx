import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';

export interface ChatBubble {
  id: number;
  /** true = written by the viewer's side (right-hand, teal). */
  mine: boolean;
  who: string;
  text: string;
  createdAt: string;
  /** A small line under the bubble (delivery state). */
  note?: { text: string; error?: boolean } | null;
}

interface ChatMessagesProps {
  messages: ChatBubble[];
  empty: string;
}

/** step11 (2026-12-28): the bubbles of a request's private chat (asker ↔ the team). */
export function ChatMessages({ messages, empty }: ChatMessagesProps) {
  if (!messages.length) return <p className="py-2 text-xs text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto py-1">
      {messages.map((m) => (
        <li key={m.id} className={cn('flex flex-col', m.mine ? 'items-end' : 'items-start')}>
          <div
            className={cn(
              'max-w-[85%] rounded-xl px-3 py-1.5 text-xs',
              m.mine ? 'bg-teal-600 text-white' : 'border bg-white text-foreground',
            )}
          >
            <p className="whitespace-pre-line">{m.text}</p>
          </div>
          <span className="mt-0.5 text-[10px] text-muted-foreground">
            {m.who} · {fmtDateTime(m.createdAt)}
          </span>
          {m.note && (
            <span className={cn('text-[10px]', m.note.error ? 'text-destructive' : 'text-muted-foreground')}>
              {m.note.text}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
