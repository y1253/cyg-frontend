import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CustomerCategory } from "@/api/customerRules";
import { cn } from "@/lib/utils";
import { TYPE_LABELS } from "@/components/Companies/account-type-labels";
import { KEEP, type Draft } from "./rule-draft";

export function RuleDialog({
  draft,
  categories,
  pending,
  error,
  onChange,
  onCancel,
  onSave,
}: {
  draft: Draft;
  categories: CustomerCategory[];
  pending: boolean;
  error: string | null;
  onChange: (d: Draft) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const isItem = draft.section === "items";
  const keyLabel = isItem ? "Receipt item" : "Payee name";

  const groups = useMemo(() => {
    const byType = new Map<string, CustomerCategory[]>();
    for (const c of categories) {
      byType.set(c.type, [...(byType.get(c.type) ?? []), c]);
    }
    return [...byType.entries()];
  }, [categories]);
  const selectLabels = useMemo(
    () => ({
      [KEEP]: "Leave as it is",
      ...Object.fromEntries(categories.map((c) => [c.name, c.name])),
    }),
    [categories],
  );

  const hasCategory = draft.category !== KEEP;
  const canSave =
    !!draft.key.trim() &&
    (isItem ? hasCategory : !!draft.name.trim() || hasCategory);

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {draft.mode === "add"
              ? "Add a rule"
              : isItem
                ? "Edit rule"
                : `Edit ${draft.key}`}
          </DialogTitle>
          <DialogDescription>
            Saved for this customer's books. Their existing rows move right
            away, and every statement or receipt they upload later follows it.
            {!isItem &&
              " If this company sends bank transactions to QuickBooks, the payee is renamed there and the transactions are updated."}
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave && !pending) onSave();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rule-key">{keyLabel}</Label>
            <Input
              id="rule-key"
              value={draft.key}
              readOnly={draft.mode === "edit"}
              className={cn(
                draft.mode === "edit" && "bg-muted text-muted-foreground",
              )}
              placeholder={isItem ? "e.g. Pampers" : "e.g. Walmart"}
              onChange={(e) => onChange({ ...draft, key: e.target.value })}
            />
          </div>

          {!isItem && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rule-name">
                Rename to{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="rule-name"
                value={draft.name}
                placeholder="Leave empty to keep the name"
                onChange={(e) => onChange({ ...draft, name: e.target.value })}
              />
            </div>
          )}

          {draft.renameOnly ? (
            <p className="text-xs text-muted-foreground">
              It has sub-names, so its categories are set on each of them.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              <Label>Category</Label>
              <Select
                items={selectLabels}
                value={
                  isItem && draft.category === KEEP ? null : draft.category
                }
                onValueChange={(v) =>
                  onChange({ ...draft, category: v ?? KEEP })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {!isItem && (
                    <SelectItem value={KEEP}>Leave as it is</SelectItem>
                  )}
                  {groups.map(([type, list]) => (
                    <SelectGroup key={type}>
                      <SelectLabel>{TYPE_LABELS[type] ?? type}</SelectLabel>
                      {list.map((c) => (
                        <SelectItem key={c.name} value={c.name}>
                          {c.name}
                          {c.custom && (
                            <span className="ml-1 text-xs text-muted-foreground">
                              (theirs)
                            </span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSave || pending}>
              {pending ? "Saving…" : "Save rule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
