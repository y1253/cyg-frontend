import { useBrowserSession } from '@/hooks/agents/useBrowserSession';
import { ActionLine } from './ActionLine';

export function SessionActions({
  companyId,
  agentId,
  sessionId,
}: {
  companyId: number;
  agentId: number;
  sessionId: number;
}) {
  const session = useBrowserSession(companyId, agentId, sessionId);
  if (session.isLoading) {
    return <p className="px-3 pb-2 text-xs text-muted-foreground">Loading…</p>;
  }
  if (session.isError || !session.data) {
    return <p className="px-3 pb-2 text-xs text-destructive">Could not load the steps.</p>;
  }
  if (!session.data.actions.length) {
    return <p className="px-3 pb-2 text-xs text-muted-foreground">No steps.</p>;
  }
  return (
    <ol className="flex max-h-80 flex-col gap-1.5 overflow-y-auto border-t bg-muted/30 px-3 py-2 text-xs">
      {session.data.actions.map((a) => (
        <ActionLine key={a.id} action={a.action} detail={a.detail} at={a.createdAt} />
      ))}
    </ol>
  );
}
