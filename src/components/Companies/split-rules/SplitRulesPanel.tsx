import { useState } from "react";
import { Layers, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SplitGroup, SplitRule } from "@/api/customerNames";
import { useSplitRules } from '@/hooks/customer-rules/useSplitRules';
import { cn } from "@/lib/utils";
import { rateLabel, type SplitTarget, type Tax } from "./split-rules";
import { SplitRuleDialog } from "./SplitRuleDialog";
import { SplitRuleRow } from "./SplitRuleRow";

/**
 * step8: the Rules tab's "Split rules" section — every rule and group of the book, made,
 * changed and removed like on the customer site. Picking one on a name is in the name editor.
 */
export function SplitRulesPanel({
  companyId,
  tax,
  categories,
  canEdit,
}: {
  companyId: number;
  tax: Tax | undefined;
  categories: string[];
  canEdit: boolean;
}) {
  const { change, refresh } = useSplitRules(companyId);
  const [editing, setEditing] = useState<SplitTarget | null>(null);
  const [removing, setRemoving] = useState<
    { kind: "rule"; rule: SplitRule } | { kind: "group"; group: SplitGroup } | null
  >(null);

  if (!tax) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Loading split rules…
      </p>
    );
  }
  const groupName = (id: number | null) =>
    tax.groups.find((g) => g.id === id)?.name ?? "";

  const remove = () => {
    if (!removing) return;
    change.mutate(
      {
        method: "DELETE",
        path:
          removing.kind === "rule"
            ? `/agencies/${removing.rule.id}`
            : `/split-groups/${removing.group.id}`,
      },
      {
        onSuccess: () => {
          refresh();
          setRemoving(null);
        },
      },
    );
  };

  return (
    <div className="flex min-w-0 flex-col">
      {canEdit && (
        <div className="flex flex-wrap gap-2 border-b px-4 py-2.5">
          <Button size="sm" variant="outline" onClick={() => setEditing({ kind: "rule" })}>
            <Plus size={14} /> New split rule
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={tax.agencies.length === 0}
            onClick={() => setEditing({ kind: "group" })}
          >
            <Layers size={14} /> New split group
          </Button>
        </div>
      )}
      {tax.agencies.length === 0 && tax.groups.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No split rules yet.
        </p>
      )}
      {tax.agencies.map((a) => (
        <SplitRuleRow
          key={`a${a.id}`}
          title={a.name}
          detail={[
            rateLabel(a),
            a.category ? `→ ${a.category}` : "→ its own name",
          ].join(" · ")}
          badges={
            <>
              {a.groupId !== null && (
                <Badge variant="outline">in {groupName(a.groupId)}</Badge>
              )}
              <Badge variant="outline" className={cn(!a.active && "text-muted-foreground")}>
                {a.groupId !== null
                  ? `${a.active ? "On" : "Off"} with its group`
                  : a.active
                    ? "Active"
                    : "Off"}
              </Badge>
            </>
          }
          canEdit={canEdit}
          onEdit={() => setEditing({ kind: "rule", rule: a })}
          onRemove={() => setRemoving({ kind: "rule", rule: a })}
        />
      ))}
      {tax.groups.map((g) => (
        <SplitRuleRow
          key={`g${g.id}`}
          title={g.name}
          detail={`Group: ${
            g.agencyIds
              .map((id) => tax.agencies.find((a) => a.id === id)?.name)
              .filter(Boolean)
              .join(", ") || "no rules"
          }`}
          badges={
            <Badge variant="outline" className={cn(!g.active && "text-muted-foreground")}>
              {g.active ? "Active" : "Off"}
            </Badge>
          }
          canEdit={canEdit}
          onEdit={() => setEditing({ kind: "group", group: g })}
          onRemove={() => setRemoving({ kind: "group", group: g })}
        />
      ))}

      {editing && (
        <SplitRuleDialog
          companyId={companyId}
          target={editing}
          tax={tax}
          categories={categories}
          onClose={() => setEditing(null)}
        />
      )}

      <Dialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Remove {removing?.kind === "group" ? "this split group" : "this split rule"}?
            </DialogTitle>
            <DialogDescription>
              {removing?.kind === "group"
                ? "Its rules become individual rules; names keep them."
                : "The splits it already made stay; it splits nothing new."}
            </DialogDescription>
          </DialogHeader>
          {change.error instanceof Error && removing && (
            <p className="text-sm text-destructive">{change.error.message}</p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={change.isPending} onClick={remove}>
              {change.isPending ? "Removing…" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
