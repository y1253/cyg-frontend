import { useState } from 'react';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import type { AiInstructionChange } from '@/api/aiInstructions';
import { Button } from '@/components/ui/button';
import { useRevertAiInstructionChange } from '@/hooks/ai-review/useRevertAiInstructionChange';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { BY_LABEL } from './ai-instruction-labels';

interface ChangeRowProps {
  change: AiInstructionChange;
}

export function ChangeRow({ change: c }: ChangeRowProps) {
  const revert = useRevertAiInstructionChange();
  const [open, setOpen] = useState(false);
  const canRevert = c.action !== 'REVERT' && !c.revertedAt;
  return (
    <li className={cn('rounded-xl border bg-white px-4 py-3 text-sm', c.revertedAt && 'opacity-60')}>
      <div className="flex flex-wrap items-start gap-3">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-start gap-1.5 text-left"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <ChevronDown size={15} className="mt-0.5 shrink-0" /> : <ChevronRight size={15} className="mt-0.5 shrink-0" />}
          <span className="min-w-0">
            <span className="font-medium">{c.title}</span>{' '}
            <span className="text-xs text-muted-foreground">
              {c.action.toLowerCase()} by {c.staffUser?.name ?? BY_LABEL[c.by] ?? c.by} · {fmtDateTime(c.createdAt)}
              {c.revertedAt && ' · reverted'}
            </span>
            {c.reason && <span className="mt-0.5 block text-muted-foreground">{c.reason}</span>}
          </span>
        </button>
        {canRevert && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1"
            disabled={revert.isPending}
            onClick={() => revert.mutate(c.id)}
          >
            <RotateCcw size={13} /> Revert
          </Button>
        )}
      </div>
      {revert.error && <p className="mt-1 text-xs text-destructive">{revert.error.message}</p>}
      {open && (
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          <TextBox label="Before" text={c.beforeText} />
          <TextBox label="After" text={c.afterText} />
        </div>
      )}
    </li>
  );
}

function TextBox({ label, text }: { label: string; text: string | null }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[11px] font-semibold text-muted-foreground uppercase">{label}</p>
      <pre className="max-h-64 overflow-auto rounded-lg bg-muted/60 p-2 text-xs whitespace-pre-wrap">
        {text ?? '—'}
      </pre>
    </div>
  );
}
