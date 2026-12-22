import { Badge } from '@/components/ui/badge';
import type { BrowserAction } from '@/api/agents';

const ACTION_LABEL: Record<BrowserAction['action'], string> = {
  open: 'Opened',
  click: 'Clicked',
  type: 'Typed',
  press: 'Pressed',
  snapshot: 'Read the page',
};

function time(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { timeStyle: 'medium' });
}

export function ActionLine({
  action,
  detail,
  at,
  tab,
}: {
  action: BrowserAction['action'];
  detail: string;
  at: string;
  /** step13: the tab it was taken on, in the all-tabs list. */
  tab?: string;
}) {
  return (
    <li className="flex flex-col gap-0.5 border-b pb-1.5 last:border-b-0">
      <span className="flex items-center gap-1.5">
        <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
          {ACTION_LABEL[action] ?? action}
        </Badge>
        {tab && (
          <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
            {tab}
          </Badge>
        )}
        <span className="text-muted-foreground">{time(at)}</span>
      </span>
      <span className="break-all">{detail}</span>
    </li>
  );
}
