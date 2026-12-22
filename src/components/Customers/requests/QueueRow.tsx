import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Bug, GripVertical, Lightbulb, Pin, PinOff, Users } from 'lucide-react';
import type { QueueEntry } from '@/api/featureRequests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FEATURE_STATUS, FEATURE_TYPE } from './request-labels';

interface QueueRowProps {
  entry: QueueEntry;
  divider: boolean;
  onUnpin: () => void;
  busy: boolean;
}

export function QueueRow({
  entry: e,
  divider,
  onUnpin,
  busy,
}: QueueRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: e.id });
  const t = FEATURE_TYPE[e.type] ?? FEATURE_TYPE.FEATURE;
  const s = FEATURE_STATUS[e.status] ?? FEATURE_STATUS.OPEN;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && 'relative z-10 opacity-80')}
    >
      {divider && <div className="mb-1.5 border-t border-dashed border-indigo-200" />}
      <div className="flex items-center gap-2 rounded-xl border bg-white px-2 py-2 text-sm">
        <button
          type="button"
          title="Drag to move"
          aria-label="Drag to move this request"
          className="flex h-7 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={14} />
        </button>
        <span className="w-7 shrink-0 text-right font-semibold tabular-nums text-indigo-700">#{e.position}</span>
        <Badge variant="outline" className={cn('shrink-0 gap-1 px-1.5 py-0 text-[11px]', t.className)}>
          {e.type === 'BUG' ? <Bug className="size-3" /> : <Lightbulb className="size-3" />}
          {t.label}
        </Badge>
        <span className="min-w-0 flex-1 truncate font-medium">{e.summary}</span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground" title="People who asked">
          <Users className="size-3.5" />
          {e.people}
        </span>
        <Badge variant="outline" className={cn('hidden shrink-0 px-1.5 py-0 text-[11px] sm:inline-flex', s.className)}>
          {s.label}
        </Badge>
        {e.pinned ? (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 shrink-0 gap-1 px-2 text-xs text-indigo-700"
            onClick={onUnpin}
            disabled={busy}
            title="Pinned here by an admin — unpin to let it rank by itself"
          >
            <PinOff className="size-3.5" /> Unpin
          </Button>
        ) : (
          <span className="flex h-7 w-[4.25rem] shrink-0 items-center justify-center text-muted-foreground/40" title="Ranked automatically">
            <Pin className="size-3.5" />
          </span>
        )}
      </div>
    </li>
  );
}
