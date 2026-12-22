import { useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Pencil } from 'lucide-react';
import type { AiInstruction } from '@/api/aiInstructions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useUpdateAiInstruction } from '@/hooks/ai-review/useUpdateAiInstruction';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';

interface InstructionRowProps {
  instruction: AiInstruction;
}

export function InstructionRow({ instruction: i }: InstructionRowProps) {
  const update = useUpdateAiInstruction();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(i.text);

  return (
    <li className={cn('rounded-xl border bg-white px-4 py-3 text-sm', i.isStrong && 'border-indigo-200')}>
      <div className="flex flex-wrap items-start gap-3">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-start gap-1.5 text-left"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <ChevronDown size={15} className="mt-0.5 shrink-0" /> : <ChevronRight size={15} className="mt-0.5 shrink-0" />}
          <span className="min-w-0">
            <span className="font-medium">{i.title}</span>{' '}
            <span className="text-xs text-muted-foreground">
              {i.key} · updated {fmtDateTime(i.updatedAt)}
            </span>
            {i.locked && !i.isStrong && (
              <span className="ml-1.5 inline-flex items-center gap-0.5 text-xs text-amber-700">
                <Lock size={11} /> staff only
              </span>
            )}
          </span>
        </button>
        {!editing && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1"
            onClick={() => (setText(i.text), setEditing(true), setOpen(true))}
          >
            <Pencil size={13} /> Edit
          </Button>
        )}
      </div>
      {open &&
        (editing ? (
          <div className="mt-2 flex flex-col gap-2">
            <Textarea
              value={text}
              rows={Math.min(24, Math.max(4, text.split('\n').length + 1))}
              className="font-mono text-xs"
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex items-center justify-end gap-2">
              {update.error && <span className="mr-auto text-xs text-destructive">{update.error.message}</span>}
              <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={update.isPending || !text.trim() || text === i.text}
                onClick={() => update.mutate({ id: i.id, text }, { onSuccess: () => setEditing(false) })}
              >
                Save
              </Button>
            </div>
          </div>
        ) : (
          <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-muted/60 p-2 text-xs whitespace-pre-wrap">
            {i.text}
          </pre>
        ))}
    </li>
  );
}
