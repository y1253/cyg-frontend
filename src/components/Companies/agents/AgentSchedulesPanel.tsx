import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { monthDayLabel, WEEKDAYS } from '@/lib/cycle';
import type { AgentSchedule } from '@/api/agents';
import { useAgentSchedules } from '@/hooks/agents/useAgentSchedules';
import { useAgentScheduleActions } from '@/hooks/agents/useAgentScheduleActions';
import { ScheduleForm } from './ScheduleForm';

function describe(s: AgentSchedule): string {
  switch (s.cycle) {
    case 'DAILY':
      return `Every day at ${s.timeOfDay}`;
    case 'WEEKLY':
      return `Every ${WEEKDAYS[s.weekday ?? 1]} at ${s.timeOfDay}`;
    case 'MONTHLY':
      return `Every month on ${monthDayLabel(s.monthDay ?? 1)} at ${s.timeOfDay}`;
    case 'ONCE':
      return `Once, ${s.runDate} at ${s.timeOfDay}`;
  }
}

function fmt(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : '—';
}

/**
 * step12: what an agent does on its own clock ("every Monday at 9:00, check the bank
 * feeds"). Times are New York time. Kept and run by the agents server.
 */
export function AgentSchedulesPanel({
  companyId,
  agentId,
}: {
  companyId: number;
  agentId: number;
}) {
  const schedules = useAgentSchedules(companyId, agentId);
  const change = useAgentScheduleActions(companyId, agentId);
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Work the agent starts on its own, at a time you set (New York time).
      </p>

      {schedules.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : schedules.isError ? (
        <p className="text-sm text-destructive">{(schedules.error as Error).message}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {schedules.data?.length === 0 && !adding && (
            <li className="text-sm text-muted-foreground">No schedules yet.</li>
          )}
          {schedules.data?.map((s) => (
            <li key={s.id} className="flex items-start gap-3 rounded-md border px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{s.title}</p>
                <p className="text-xs text-muted-foreground">
                  {describe(s)} · next {s.enabled ? fmt(s.nextRunAt) : 'off'}
                  {s.lastRunAt ? ` · last ${fmt(s.lastRunAt)}` : ''}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-xs">{s.instruction}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={change.isPending}
                onClick={() =>
                  change.mutate({
                    action: 'update',
                    scheduleId: s.id,
                    input: { enabled: !s.enabled },
                  })
                }
              >
                {s.enabled ? 'Pause' : 'Resume'}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Delete ${s.title}`}
                disabled={change.isPending}
                onClick={() => change.mutate({ action: 'delete', scheduleId: s.id })}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <ScheduleForm
          busy={change.isPending}
          onCancel={() => setAdding(false)}
          onSave={(input) =>
            change.mutate({ action: 'add', input }, { onSuccess: () => setAdding(false) })
          }
        />
      ) : (
        <Button variant="outline" className="self-start" onClick={() => setAdding(true)}>
          <Plus className="mr-1 size-4" />
          Add schedule
        </Button>
      )}
      {change.isError && (
        <p className="text-sm text-destructive">{(change.error as Error).message}</p>
      )}
    </div>
  );
}
