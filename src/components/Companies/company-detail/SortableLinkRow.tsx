import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

interface SortableLinkRowProps {
  id: number;
  disabled: boolean;
  children: (handle: React.ReactNode) => React.ReactNode;
}

/**
 * One draggable row in the links list.
 *
 * The drag listeners go on the grip handle passed to `children`, not on the row
 * itself — the row is full of anchors, copy buttons and reveal toggles that must
 * stay clickable. Dragging is disabled outright while any row is being edited, so
 * a drag can't reorder the list out from under an open form.
 */
export function SortableLinkRow({
  id,
  disabled,
  children,
}: SortableLinkRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id, disabled });

  const handle = disabled ? null : (
    <button
      type="button"
      title="Drag to reorder"
      aria-label="Drag to reorder link"
      className="w-5 h-7 -ml-1.5 shrink-0 flex items-center justify-center rounded text-muted-foreground/50 hover:text-foreground hover:bg-muted cursor-grab active:cursor-grabbing touch-none transition-colors"
      {...attributes}
      {...listeners}
    >
      <GripVertical size={14} />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? 'relative z-10 opacity-80' : undefined}
    >
      {children(handle)}
    </div>
  );
}
