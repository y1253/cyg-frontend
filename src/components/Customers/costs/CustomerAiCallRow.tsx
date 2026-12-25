import { FEATURE_LABEL, compact, usd } from '@/api/aiCosts';
import type { CustomerAiCall } from '@/api/customers';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '../customer-format';

/** The columns of the AI requests list — shared by its header and its rows. */
export const AI_CALL_GRID =
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-[9.5rem_minmax(0,1.4fr)_minmax(0,1fr)_4.5rem_4.5rem_4.5rem_4rem_5.5rem]';

const seconds = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`);

/** One OpenAI request in a customer's AI requests list. */
export function CustomerAiCallRow({
  call: r,
  ref,
}: {
  call: CustomerAiCall;
  ref?: (el: HTMLDivElement | null) => void;
}) {
  const audio = r.audioInputTokens + r.audioOutputTokens;
  return (
    <div ref={ref} className={cn(AI_CALL_GRID, 'px-4 py-3 text-sm')}>
      <span className="text-muted-foreground hidden text-xs whitespace-nowrap md:block">
        {fmtDateTime(r.createdAt)}
      </span>
      <div className="min-w-0">
        <p className="truncate">{FEATURE_LABEL[r.feature] ?? r.feature}</p>
        <p className="text-muted-foreground truncate text-xs md:hidden">
          {fmtDateTime(r.createdAt)} · <span className="font-mono">{r.model}</span> · {compact(r.inputTokens)} in ·{' '}
          {compact(r.outputTokens)} out
        </p>
        {audio > 0 && (
          <p className="text-muted-foreground text-[11px]">
            audio {compact(r.audioInputTokens)} in · {compact(r.audioOutputTokens)} out
          </p>
        )}
        {r.audioSeconds > 0 && <p className="text-muted-foreground text-[11px]">{r.audioSeconds}s of audio</p>}
      </div>
      <span className="hidden truncate font-mono text-xs md:block" title={r.model}>
        {r.model}
      </span>
      <span className="hidden text-right tabular-nums md:block">{r.inputTokens.toLocaleString()}</span>
      <span className="text-muted-foreground hidden text-right tabular-nums md:block">
        {r.cachedInputTokens ? r.cachedInputTokens.toLocaleString() : '—'}
      </span>
      <span className="hidden text-right tabular-nums md:block">{r.outputTokens.toLocaleString()}</span>
      <span className="text-muted-foreground hidden text-right text-xs tabular-nums md:block">
        {seconds(r.durationMs)}
      </span>
      <span className="text-right font-medium tabular-nums">
        {r.costUsd === null ? (
          <Badge variant="outline" className="border-amber-300 text-[10px] text-amber-700">
            No price
          </Badge>
        ) : (
          usd(r.costUsd)
        )}
      </span>
    </div>
  );
}
