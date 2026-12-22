import { type ReactNode } from 'react';
import { X } from 'lucide-react';

export function RuleChip({
  text,
  title,
  onRemove,
}: {
  text: ReactNode;
  title: string;
  onRemove?: () => void;
}) {
  return (
    <span
      title={title}
      className="inline-flex max-w-full items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-[11px] text-muted-foreground"
    >
      <span className="truncate">{text}</span>
      {onRemove && (
        <button
          type="button"
          draggable={false}
          title="Remove this rule"
          className="shrink-0 hover:text-destructive"
          onClick={onRemove}
        >
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}
