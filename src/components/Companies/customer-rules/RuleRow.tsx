import { type ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function RowActions({
  onEdit,
  onRemove,
}: {
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex shrink-0 justify-end gap-1">
      <Button size="icon-sm" variant="ghost" title="Edit" onClick={onEdit}>
        <Pencil size={14} />
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        title="Remove"
        className="text-muted-foreground hover:text-destructive"
        onClick={onRemove}
      >
        <Trash2 size={14} />
      </Button>
    </div>
  );
}

/**
 * A rule as one stacked row (2026-11-27, user: no sideways scrolling) — the main line, the
 * details wrapping under it, the actions at the end. Never wider than the card.
 */
export function RuleRow({
  title,
  details,
  canEdit,
  onEdit,
  onRemove,
}: {
  title: ReactNode;
  details: ReactNode;
  canEdit: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <li className="flex min-w-0 items-start gap-2 px-4 py-2 text-sm">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="min-w-0 truncate font-medium">{title}</div>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {details}
        </div>
      </div>
      {canEdit && <RowActions onEdit={onEdit} onRemove={onRemove} />}
    </li>
  );
}
