import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CustomerNameRule } from "@/api/customerRules";
import { cn } from "@/lib/utils";
import { RuleRow } from "./RuleRow";

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Empty({ searching }: { searching: boolean }) {
  return (
    <p className="py-10 text-center text-sm text-muted-foreground">
      {searching
        ? "No rules match your search."
        : "The customer has no rules here yet."}
    </p>
  );
}

function CategoryBadge({
  value,
  inherited,
}: {
  value: string | null;
  inherited?: boolean;
}) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge
      variant="secondary"
      className={cn(
        "max-w-full truncate font-normal",
        inherited && "bg-transparent border border-dashed",
      )}
      title={inherited ? "The payee name's category" : undefined}
    >
      {value}
    </Badge>
  );
}

export function NameRulesTable({
  rules,
  canEdit,
  searching,
  onEdit,
  onRemove,
}: {
  rules: CustomerNameRule[];
  canEdit: boolean;
  searching: boolean;
  onEdit: (r: CustomerNameRule) => void;
  onRemove: (r: CustomerNameRule) => void;
}) {
  if (!rules.length) return <Empty searching={searching} />;
  return (
    <ul className="divide-y">
      {rules.map((r) => (
        <RuleRow
          key={r.id}
          canEdit={canEdit}
          onEdit={() => onEdit(r)}
          onRemove={() => onRemove(r)}
          title={
            <span title={r.matchKey}>
              {r.matchKey}
              {r.name && (
                <>
                  {" "}
                  <ArrowRight size={12} className="inline text-teal-600" />{" "}
                  {r.name}
                </>
              )}
            </span>
          }
          details={
            <>
              <CategoryBadge
                value={r.effectiveCategory}
                inherited={!r.category && !!r.effectiveCategory}
              />
              <span className="tabular-nums">
                {r.rows} row{r.rows === 1 ? "" : "s"}
              </span>
              <span>updated {fmtDate(r.updatedAt)}</span>
            </>
          }
        />
      ))}
    </ul>
  );
}
