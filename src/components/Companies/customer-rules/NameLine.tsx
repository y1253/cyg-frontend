import { type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ChevronDown, ChevronRight, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { money } from "./money";

/** One row: handle, name (+ chevron), chips wrapping under it, amount and rows, actions. */
export function NameLine({
  dropKey,
  title,
  rows,
  total,
  over,
  hint,
  handle,
  open,
  onToggle,
  chips,
  extra,
  actions,
}: {
  dropKey: string;
  title: string;
  rows: number;
  total: number;
  over: boolean;
  hint: string | null;
  handle: ((e: ReactPointerEvent) => void) | null;
  open?: boolean;
  onToggle: () => void;
  chips: Array<string | null | false>;
  extra?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div
      data-drop-key={dropKey}
      className={cn(
        "flex min-w-0 items-start gap-2 px-4 py-2 text-sm transition-colors",
        over && !hint && "bg-teal-50 ring-1 ring-inset ring-teal-400",
        over && hint && "bg-muted",
      )}
    >
      {handle ? (
        <span
          onPointerDown={handle}
          title="Drag onto another name to merge"
          className="mt-0.5 shrink-0 cursor-grab touch-none select-none text-muted-foreground hover:text-foreground"
        >
          <GripVertical className="size-4" />
        </span>
      ) : (
        <span className="size-4 shrink-0" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {open === undefined ? (
          <span className="min-w-0 truncate font-medium">{title}</span>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            className="flex min-w-0 items-center gap-1 text-left font-medium"
            title={open ? "Close its settings" : "Open its settings"}
          >
            {open ? (
              <ChevronDown className="size-3.5 shrink-0" />
            ) : (
              <ChevronRight className="size-3.5 shrink-0" />
            )}
            <span className="truncate">{title}</span>
          </button>
        )}
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {hint ? (
            <span className="text-foreground">{hint}</span>
          ) : (
            <>
              {chips
                .filter((c): c is string => !!c)
                .map((c, i) => (
                  <span key={i} className="min-w-0 break-words">
                    {c}
                  </span>
                ))}
              {extra}
            </>
          )}
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="tabular-nums">{money(total)}</span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {rows} row{rows === 1 ? "" : "s"}
        </span>
      </div>
      {actions !== undefined && <span className="w-8 shrink-0">{actions}</span>}
    </div>
  );
}
