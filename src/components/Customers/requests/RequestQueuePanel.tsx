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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { usePinRequest } from '@/hooks/feature-requests/usePinRequest';
import { useRequestQueue } from '@/hooks/feature-requests/useRequestQueue';
import { useUnpinRequest } from '@/hooks/feature-requests/useUnpinRequest';
import { QueueRow } from './QueueRow';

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
