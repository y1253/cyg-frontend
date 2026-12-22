import { RefreshCw } from 'lucide-react';
import type { AppTaskSchedule } from '@/api/taskSchedules';
import { formatCycle } from './company-detail-utils';

// ─── Cycle badge (circular) ───────────────────────────────────────────────────

interface CycleBadgeProps {
  schedule: AppTaskSchedule;
}

export function CycleBadge({ schedule }: CycleBadgeProps) {
  const label = formatCycle(schedule);
  return (
    <span
      title={label}
      className="w-9 h-9 rounded-full bg-blue-100 border-2 border-blue-300 text-blue-700
                 flex flex-col items-center justify-center shrink-0 leading-none gap-0.5"
    >
      <RefreshCw size={9} />
      <span className="text-[9px] font-bold leading-tight text-center px-0.5">{label.replace('Every ', '')}</span>
    </span>
  );
}
