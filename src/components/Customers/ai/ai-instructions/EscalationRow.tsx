import { Link } from 'react-router-dom';
import type { AiEscalation } from '@/api/aiInstructions';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { VERDICT } from './ai-instruction-labels';

interface EscalationRowProps {
  escalation: AiEscalation;
}

export function EscalationRow({ escalation: e }: EscalationRowProps) {
  const v = VERDICT[e.verdict] ?? VERDICT.UNSURE;
  return (
    <li className="rounded-xl border bg-white px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className={cn('px-1.5 py-0 text-[11px]', v.className)}>
          {v.label}
        </Badge>
        {e.customer ? (
          <Link to={`/admin/customers/${e.customer.id}`} className="font-medium hover:underline">
            {e.customer.name}
          </Link>
        ) : (
          <span className="font-medium">A customer</span>
        )}
        <span className="text-xs text-muted-foreground">
          {e.companyName ?? 'personal books'} · {e.channel.toLowerCase()} · {fmtDateTime(e.createdAt)}
          {e.changes > 0 && ` · ${e.changes} change${e.changes === 1 ? '' : 's'}`}
        </span>
      </div>
      <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-muted-foreground">{e.complaint}</p>
      {e.summary && <p className="mt-1.5">{e.summary}</p>}
    </li>
  );
}
