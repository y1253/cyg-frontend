import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { SplitRateInput, SplitRule } from "@/api/customerNames";
import { useSplitRules } from '@/hooks/customer-rules/useSplitRules';
import { rateLabel, type Side, type SplitTarget, type Tax } from "./split-rules";
import { SideField } from "./SideField";

const OWN = "__own__";

function sideOf(rule: SplitRule | undefined, kind: "SALES" | "PURCHASE"): Side {
  const r = rule?.rates.find((x) => x.kind === kind);
  if (!r) return { value: "", mode: "PERCENT" };
  return r.mode === "FIXED"
    ? { value: String(r.amount ?? ""), mode: "FIXED" }
    : { value: String(r.rate), mode: "PERCENT" };
}

function rateOf(kind: "SALES" | "PURCHASE", side: Side): SplitRateInput | null {
  const n = Number(side.value.trim());
  if (!side.value.trim() || !Number.isFinite(n) || n <= 0) return null;
  return side.mode === "FIXED"
    ? { kind, mode: "FIXED", amount: Math.round(n * 100) / 100 }
    : { kind, mode: "PERCENT", rate: n };
}

/**
 * step8 (2026-12-02): the customer site's split-rule window on the internal Rules tab — one
 * rule (Name, In, Out, its own category, Active) or a split group (its name, Active, which
 * rules it holds). Saved through the customer API's own code; in QuickBooks a split stays
 * ONE transaction, under "<name>-mix" when its lines span several categories.
 */
export function SplitRuleDialog({
  companyId,
  target,
  tax,
  categories,
  onClose,
  onSaved,
}: {
  companyId: number;
  target: SplitTarget;
  tax: Tax;
  categories: string[];
  onClose: () => void;
  /** The rule / group just made or changed, with the rule ids a name picks for it. */
  onSaved?: (made: { kind: "rule" | "group"; id: number; agencyIds: number[] }) => void;
}) {
  const { create, change, refresh } = useSplitRules(companyId);
  const rule = target.kind === "rule" ? target.rule : undefined;
  const group = target.kind === "group" ? target.group : undefined;
  const [name, setName] = useState(rule?.name ?? group?.name ?? "");
  const [inSide, setIn] = useState<Side>(sideOf(rule, "SALES"));
  const [outSide, setOut] = useState<Side>(sideOf(rule, "PURCHASE"));
  const [category, setCategory] = useState(rule?.category ?? OWN);
  const [active, setActive] = useState(rule?.active ?? group?.active ?? true);
  const [picked, setPicked] = useState<Set<number>>(
    new Set(group?.agencyIds ?? []),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inGroup = rule?.groupId != null;
  const groupName = (id: number | null) =>
    tax.groups.find((g) => g.id === id)?.name ?? "";

  const saveRule = async () => {
    const rates = [rateOf("SALES", inSide), rateOf("PURCHASE", outSide)].filter(
      (r): r is SplitRateInput => r !== null,
    );
    if (!rates.length) throw new Error("Give the split rule an In or an Out rate");
    const body = {
      name: name.trim(),
      rates,
      category: category === OWN ? null : category,
      ...(inGroup ? {} : { active }),
    };
    if (rule) {
      await change.mutateAsync({ method: "PATCH", path: `/agencies/${rule.id}`, body });
      return rule.id;
    }
    return (await create.mutateAsync({ path: "/agencies", body })).createdId;
  };

  const saveGroup = async () => {
    if (!group && picked.size === 0) throw new Error("Tick the rules it holds");
    let id = group?.id;
    if (group) {
      await change.mutateAsync({
        method: "PATCH",
        path: `/split-groups/${group.id}`,
        body: { name: name.trim(), active },
      });
    } else {
      id = (
        await create.mutateAsync({
          path: "/split-groups",
          body: { name: name.trim(), active },
        })
      ).createdId;
    }
    for (const a of tax.agencies) {
      const want = picked.has(a.id);
      if (want && a.groupId !== id)
        await change.mutateAsync({
          method: "PATCH",
          path: `/agencies/${a.id}`,
          body: { groupId: id },
        });
      else if (!want && a.groupId === id)
        await change.mutateAsync({
          method: "PATCH",
          path: `/agencies/${a.id}`,
          body: { groupId: null },
        });
    }
    return id!;
  };

  const submit = async () => {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const id = target.kind === "rule" ? await saveRule() : await saveGroup();
      refresh();
      onSaved?.({
        kind: target.kind,
        id,
        agencyIds: target.kind === "rule" ? [id] : [...picked],
      });
      onClose();
    } catch (err) {
      refresh();
      setError(err instanceof Error ? err.message : "Could not save it");
    } finally {
      setBusy(false);
    }
  };

  const categoryItems = {
    [OWN]: "Its own name (as a tax)",
    ...Object.fromEntries(categories.map((c) => [c, c])),
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form
          className="flex min-w-0 flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {target.kind === "rule"
                ? rule
                  ? "Edit split rule"
                  : "New split rule"
                : group
                  ? "Edit split group"
                  : "New split group"}
            </DialogTitle>
            <DialogDescription>
              {target.kind === "rule"
                ? "Cuts its share out of every transaction of the names it is picked on."
                : "Its rules cut the same amount together, and are picked on a name as one."}{" "}
              In QuickBooks a split stays one transaction (under “name-mix” when it
              spans several categories).
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="split-name">Name</Label>
            <Input
              id="split-name"
              autoFocus
              value={name}
              maxLength={191}
              placeholder={target.kind === "rule" ? "e.g. GST" : "e.g. Quebec taxes"}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {target.kind === "rule" && (
            <>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                <SideField label="In (money received)" side={inSide} onChange={setIn} />
                <SideField label="Out (money spent)" side={outSide} onChange={setOut} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Its splits go to</Label>
                <Select
                  items={categoryItems}
                  value={category}
                  onValueChange={(v) => v && setCategory(v)}
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {Object.entries(categoryItems).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {target.kind === "group" && (
            <div className="flex flex-col gap-1.5">
              <Label>Its rules</Label>
              {tax.agencies.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Make a split rule first.
                </p>
              ) : (
                <div className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-md border p-2">
                  {tax.agencies.map((a) => (
                    <label
                      key={a.id}
                      className="flex min-w-0 items-center gap-2 text-sm"
                    >
                      <Checkbox
                        checked={picked.has(a.id)}
                        onCheckedChange={(c) =>
                          setPicked((prev) => {
                            const next = new Set(prev);
                            if (c) next.add(a.id);
                            else next.delete(a.id);
                            return next;
                          })
                        }
                      />
                      <span className="truncate">{a.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {rateLabel(a)}
                      </span>
                      {a.groupId !== null && a.groupId !== group?.id && (
                        <span className="shrink-0 text-xs text-amber-700">
                          moves from {groupName(a.groupId)}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {inGroup ? (
            <p className="text-xs text-muted-foreground">
              Switched on and off with its group, {groupName(rule!.groupId)}.
            </p>
          ) : (
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={active} onCheckedChange={setActive} />
              Active — splits new transactions
            </label>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
