import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import type { AiRule } from '@/api/aiRules';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useDeleteAiRule } from '@/hooks/ai-review/useDeleteAiRule';
import { useUpdateAiRule } from '@/hooks/ai-review/useUpdateAiRule';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';

interface RuleRowProps {
  rule: AiRule;
}

export function RuleRow({ rule }: RuleRowProps) {
  const update = useUpdateAiRule();
  const remove = useDeleteAiRule();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(rule.text);
  const busy = update.isPending || remove.isPending;
  const error = update.error ?? remove.error;

  return (
    <li
      className={cn(
        'rounded-xl border bg-white px-4 py-3',
        rule.status === 'PENDING' ? 'border-indigo-200' : 'border-border',
      )}
    >
      {editing ? (
        <div className="flex flex-col gap-2">
          <Textarea value={text} maxLength={200} rows={2} onChange={(e) => setText(e.target.value)} />
          <div className="flex items-center justify-end gap-2">
            <span className="mr-auto text-xs text-muted-foreground">{text.trim().length} / 200</span>
            <Button size="sm" variant="outline" onClick={() => (setEditing(false), setText(rule.text))}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={busy || text.trim().length < 3}
              onClick={() =>
                update.mutate({ id: rule.id, text: text.trim() }, { onSuccess: () => setEditing(false) })
              }
            >
              Save
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{rule.text}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <Badge variant="outline" className="mr-1.5 border-indigo-200 px-1.5 py-0 text-[10px] text-indigo-700">
                {rule.topic.toLowerCase()}
              </Badge>
              {rule.sourceCustomer ? `From ${rule.sourceCustomer.name || 'a customer'}${rule.sourceCustomer.email ? ` (${rule.sourceCustomer.email})` : ''}` : 'From a customer chat'}
              {' · '}
              {fmtDateTime(rule.createdAt)}
              {rule.reviewedBy && ` · reviewed by ${rule.reviewedBy.name}`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {rule.status !== 'ACTIVE' && (
              <Button
                size="sm"
                className="h-7 gap-1 bg-indigo-600 text-white hover:bg-indigo-700"
                disabled={busy}
                onClick={() => update.mutate({ id: rule.id, status: 'ACTIVE' })}
              >
                <Check size={13} /> Approve
              </Button>
            )}
            <Button size="sm" variant="outline" className="h-7 gap-1" disabled={busy} onClick={() => setEditing(true)}>
              <Pencil size={13} /> Edit
            </Button>
            {rule.status === 'PENDING' ? (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 gap-1 text-muted-foreground hover:text-destructive"
                disabled={busy}
                onClick={() => update.mutate({ id: rule.id, status: 'REJECTED' })}
              >
                <X size={13} /> Reject
              </Button>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 gap-1 text-muted-foreground hover:text-destructive"
                disabled={busy}
                onClick={() => remove.mutate(rule.id)}
              >
                <Trash2 size={13} /> Delete
              </Button>
            )}
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-destructive">{error.message}</p>}
    </li>
  );
}
