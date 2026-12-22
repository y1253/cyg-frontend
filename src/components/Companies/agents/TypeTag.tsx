import type { AgentMessageType } from '@/api/agents';
import { cn } from '@/lib/utils';

/** step11 part 2: where a line came from — staff's chat, the internal app, its schedule. */
const TYPE: Record<AgentMessageType, { label: string; className: string }> = {
  CHAT: {
    label: 'Chat',
    className: 'bg-violet-100 text-violet-800 border-violet-200',
  },
  API: {
    label: 'API',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  SCHEDULE: {
    label: 'Schedule',
    className: 'bg-teal-100 text-teal-800 border-teal-200',
  },
};

export function TypeTag({ type }: { type: AgentMessageType }) {
  const t = TYPE[type] ?? TYPE.API;
  return (
    <span
      className={cn(
        'shrink-0 rounded border px-1.5 py-px text-[10px] font-medium uppercase tracking-wide',
        t.className,
      )}
    >
      {t.label}
    </span>
  );
}
