import { type ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SplitRuleRow({
  title,
  detail,
  badges,
  canEdit,
  onEdit,
  onRemove,
}: {
  title: string;
  detail: string;
  badges: ReactNode;
  canEdit: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 border-b px-4 py-2.5 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-medium">{title}</span>
          {badges}
        </div>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      {canEdit && (
        <div className="flex shrink-0 gap-1">
          <Button size="icon-sm" variant="ghost" title="Edit" onClick={onEdit}>
            <Pencil size={14} />
          </Button>
          <Button size="icon-sm" variant="ghost" title="Remove" onClick={onRemove}>
            <Trash2 size={14} />
          </Button>
        </div>
      )}
    </div>
  );
}
