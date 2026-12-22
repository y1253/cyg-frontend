import { type ReactNode } from "react";
import { ArrowRight, X } from "lucide-react";
import type { CustomerNameRule } from "@/api/customerRules";

/** The NAME rules of a name: its own one, and payees renamed to it. */
export function RuleChips({
  own,
  from,
  canEdit,
  onRemove,
}: {
  own: CustomerNameRule | null;
  from: CustomerNameRule[];
  canEdit: boolean;
  onRemove: (r: CustomerNameRule) => void;
}) {
  const chip = (r: CustomerNameRule, text: ReactNode, title: string) => (
    <span
      key={r.id}
      title={title}
      className="inline-flex max-w-full items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-[11px] text-muted-foreground"
    >
      <span className="truncate">{text}</span>
      {canEdit && (
        <button
          type="button"
          title="Remove this rule"
          className="shrink-0 hover:text-destructive"
          onClick={() => onRemove(r)}
        >
          <X className="size-3" />
        </button>
      )}
    </span>
  );
  return (
    <>
      {own?.category &&
        chip(
          own,
          `rule: ${own.category}`,
          "The customer’s rule puts this name in this category",
        )}
      {from.map((r) =>
        chip(
          r,
          <>
            {r.matchKey} <ArrowRight className="inline size-3" />
          </>,
          `“${r.matchKey}” is renamed to this name${r.category ? ` (${r.category})` : ""}`,
        ),
      )}
    </>
  );
}
