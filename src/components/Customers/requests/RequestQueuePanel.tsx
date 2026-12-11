import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Bug, GripVertical, Lightbulb, Pin, PinOff, Users } from 'lucide-react';
import type { QueueEntry } from '@/api/featureRequests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePinRequest, useRequestQueue, useUnpinRequest } from '@/hooks/useFeatureRequests';
import { cn } from '@/lib/utils';
import { FEATURE_STATUS, FEATURE_TYPE } from './request-labels';

/**
 * step8 (2026-12-10): the order requests are worked in. Bugs first, then features; inside
 * each the most people first, then the oldest. Drag a row to a spot and it is PINNED there —
 * new requests and new people keep ranking automatically around it — until it is unpinned.
 * Complete and declined requests leave the queue.
 */
export function RequestQueuePanel() {
  const { data: queue = [], isLoading, isError } = useRequestQueue();
  const pin = usePinRequest();
  const unpin = useUnpinRequest();

  // A small distance keeps a click on the grip from being a zero-length drag; the keyboard
  // sensor makes reordering reachable without a mouse.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = queue.findIndex((e) => e.id === active.id);
    const to = queue.findIndex((e) => e.id === over.id);
    if (from === -1 || to === -1) return;
    const order = arrayMove(queue, from, to).map((e) => e.id);
    pin.mutate({ id: Number(active.id), position: to + 1, order });
  }

  if (isError) return <p className="text-sm text-destructive">Could not load the queue.</p>;
  if (isLoading) return <div className="h-24 animate-pulse rounded-xl bg-muted" />;
  if (!queue.length)
    return (
      <p className="rounded-xl border border-dashed border-indigo-200 bg-white/60 px-4 py-6 text-center text-sm text-muted-foreground">
        Nothing is waiting — every request is complete or declined.
      </p>
    );

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">
        Drag a request by its grip to put it where you want — it stays there (pinned) while the others keep ranking
        by bugs first, most people, then oldest. Customers see their place in line.
      </p>
      {(pin.isError || unpin.isError) && (
        <p className="text-xs text-destructive">{(pin.error ?? unpin.error)?.message}</p>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={queue.map((e) => e.id)} strategy={verticalListSortingStrategy}>
          <ol className="flex flex-col gap-1.5">
            {queue.map((e, i) => (
              <QueueRow
                key={e.id}
                entry={e}
                // A divider where the bugs end and the features start (only where it is true).
                divider={i > 0 && queue[i - 1].type === 'BUG' && e.type === 'FEATURE'}
                onUnpin={() => unpin.mutate(e.id)}
                busy={unpin.isPending && unpin.variables === e.id}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function QueueRow({
  entry: e,
  divider,
  onUnpin,
  busy,
}: {
  entry: QueueEntry;
  divider: boolean;
  onUnpin: () => void;
  busy: boolean;
}) {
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
