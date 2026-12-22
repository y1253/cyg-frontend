import { useAgentRun } from '@/hooks/agents/useAgentRun';
import { TypeTag } from './TypeTag';

export function RunTranscript({
  companyId,
  agentId,
  runId,
}: {
  companyId: number;
  agentId: number;
  runId: number;
}) {
  const run = useAgentRun(companyId, agentId, runId);
  if (run.isLoading) {
    return <p className="px-3 pb-3 text-xs text-muted-foreground">Loading…</p>;
  }
  if (run.isError || !run.data) {
    return <p className="px-3 pb-3 text-xs text-destructive">Could not load the steps.</p>;
  }
  return (
    <ol className="flex max-h-96 flex-col gap-2 overflow-y-auto border-t bg-muted/30 px-3 py-2 text-xs">
      {run.data.messages.map((m, i) => (
        <li key={i} className="flex items-start gap-2">
          <TypeTag type={m.type} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {m.role === 'assistant' && m.model && (
              <span className="w-fit rounded border border-violet-200 bg-violet-50 px-1.5 py-px text-[10px] font-medium text-violet-700">
                {m.model}
              </span>
            )}
            {m.role === 'assistant' && m.toolCalls?.length ? (
              m.toolCalls.map((c, j) => (
                <code
                  key={j}
                  className="block whitespace-pre-wrap break-all rounded bg-background px-2 py-1"
                >
                  → {c.name} {c.arguments}
                </code>
              ))
            ) : (
              <p className="whitespace-pre-wrap break-words">
                <span className="font-semibold">
                  {m.role === 'user'
                    ? m.type === 'CHAT'
                      ? 'Staff'
                      : 'Woken by'
                    : m.role === 'tool'
                      ? 'Result'
                      : 'Agent'}
                  :
                </span>{' '}
                {(m.content ?? '').slice(0, 2000)}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
