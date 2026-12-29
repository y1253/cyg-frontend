import { useState, type RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface ChatComposerProps {
  placeholder: string;
  pending: boolean;
  error: string | null;
  onSend: (text: string, done: () => void) => void;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

/** step11 (2026-12-28): the box under a request's private chat. Ctrl/Cmd+Enter sends. */
export function ChatComposer({ placeholder, pending, error, onSend, inputRef }: ChatComposerProps) {
  const [text, setText] = useState('');
  const send = () => {
    const clean = text.trim();
    if (!clean || pending) return;
    onSend(clean, () => setText(''));
  };
  return (
    <div className="mt-1">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <Textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={placeholder}
          rows={2}
          maxLength={4000}
          className="min-h-9 flex-1 bg-white"
        />
        <Button onClick={send} disabled={!text.trim() || pending} className="shrink-0">
          {pending ? 'Sending…' : 'Send'}
        </Button>
      </div>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
