import { useMemo, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { useCustomerRules } from '@/hooks/customer-rules/useCustomerRules';
import {
  useChangeCustomerRule,
  type CustomerRuleChange,
} from '@/hooks/customer-rules/useChangeCustomerRule';
import type { CustomerItemRule, CustomerNameRule } from "@/api/customerRules";
import { cn } from "@/lib/utils";
import { useDebounced } from '@/hooks/common/useDebounced';
import { useItemsPages } from '@/hooks/customer-rules/useItemsPages';
import { useNamesPages } from '@/hooks/customer-rules/useNamesPages';
import { PayeesPanel } from "./PayeesPanel";
import { CustomerNamesPanel } from "./CustomerNamesPanel";
import { ReceiptItemsPanel } from "./ReceiptItemsPanel";
import { SplitRulesPanel } from "./split-rules/SplitRulesPanel";
import { KEEP, type Draft } from "./customer-rules/rule-draft";
import { NameRulesTable } from "./customer-rules/NameRulesTable";
import { RuleDialog } from "./customer-rules/RuleDialog";

// step11.md (2026-11-25): description rules are not shown here — staff do not need the
// bank description. They still exist and still file rows on the customer API.
// step11 part 2 (2026-11-26): 'list' = every payee name, dragged onto another to merge.
// step11 part 4 (2026-11-27): the "Name rules" section is folded into it — one list where a
// name is edited (renamed / re-categorised) AND dragged; its rules show on its row.
type Section = "list" | "items" | "split";

const SECTIONS: { key: Section; label: string; hint: string }[] = [
  {
    key: "list",
    label: "Names",
    hint: "Every payee name with its sub-names and rules — edit one, or drag it onto another to merge. QuickBooks follows.",
  },
  {
    key: "items",
    label: "Receipt items",
    hint: "Every item on the customer’s receipts — set its category, or drag it onto another to merge them.",
  },
  // step8 (2026-12-02): split rules and groups, like the customer site's Names tab.
  {
    key: "split",
    label: "Split rules",
    hint: "Rules that cut a share (a tax, a fee) out of a name's transactions — pick one on a name in its editor.",
  },
];

type Removing =
  | { section: "names"; rule: CustomerNameRule }
  | { section: "items"; rule: CustomerItemRule };

function matches(q: string, ...values: (string | null)[]): boolean {
  if (!q) return true;
  return values.some((v) => v?.toLowerCase().includes(q));
}

/**
 * The customer's own bookkeeping rules for this company, as set on cygfinance.com: what
 * a payee or a receipt item is renamed to and filed under. Everybody
 * who can open the company sees them; a manager can change or remove one, which re-files
 * the customer's existing rows at once (the customer API does that, not this page).
 */
export function CustomerRulesSection({
  companyId,
  canEdit,
}: {
  companyId: number;
  canEdit: boolean;
}) {
  const { data, isLoading, error } = useCustomerRules(companyId);
  const [section, setSection] = useState<Section>("list");
  const [search, setSearch] = useState("");
  // 2026-12-01: both lists are searched and paged on the customer API.
  const q = useDebounced(search.trim(), 300);
  const hasCustomer = !!data && !data.noCustomer;
  const namePages = useNamesPages(companyId, q, hasCustomer);
  const itemPages = useItemsPages(companyId, q, hasCustomer);
  const nameHead = namePages.data?.pages[0]?.staffHead;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState<Removing | null>(null);
  const change = useChangeCustomerRule(companyId);

  // NAME rules for names the book does not have (no transactions yet) — listed under it.
  const orphanRules = useMemo(() => {
    const ids = new Set(nameHead?.orphanRuleIds ?? []);
    const lq = q.toLowerCase();
    return (data?.names ?? []).filter(
      (r) => ids.has(r.id) && matches(lq, r.matchKey, r.name, r.effectiveCategory),
    );
  }, [data, nameHead, q]);
  const counts: Record<Section, number> = {
    list: nameHead?.count ?? 0,
    items: itemPages.data?.pages[0]?.count ?? 0,
    split: (nameHead?.tax.agencies.length ?? 0) + (nameHead?.tax.groups.length ?? 0),
  };

  const openDraft = (d: Draft) => {
    change.reset();
    setDraft(d);
  };

  const askRemove = (r: Removing) => {
    change.reset();
    setRemoving(r);
  };

  const editName = (r: {
    matchKey: string;
    name: string | null;
    category: string | null;
    renameOnly?: boolean;
  }) =>
    openDraft({
      section: "names",
      mode: "edit",
      key: r.matchKey,
      name: r.name ?? "",
      category: r.renameOnly ? KEEP : (r.category ?? KEEP),
      renameOnly: r.renameOnly,
    });

  const save = () => {
    if (!draft) return;
    const key = draft.key.trim();
    const category = draft.category === KEEP ? null : draft.category;
    const c: CustomerRuleChange =
      draft.section === "items"
        ? { action: "save-item", itemKey: key, category: category ?? "" }
        : {
            action: "save-name",
            matchType: "NAME",
            matchKey: key,
            name: draft.name.trim() || null,
            category,
          };
    change.mutate(c, { onSuccess: () => setDraft(null) });
  };

  const remove = () => {
    if (!removing) return;
    const c: CustomerRuleChange =
      removing.section === "items"
        ? { action: "remove-item", itemKey: removing.rule.itemKey }
        : {
            action: "remove-name",
            matchType: removing.rule.matchType,
            matchKey: removing.rule.matchKey,
          };
    change.mutate(c, { onSuccess: () => setRemoving(null) });
  };

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        Loading rules…
      </p>
    );
  }
  if (error) {
    return (
      <p className="text-sm text-destructive py-8 text-center">
        {error instanceof Error
          ? error.message
          : "Failed to load the customer rules"}
      </p>
    );
  }
  if (!data || data.noCustomer) {
    return (
      <Card className="max-w-3xl">
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          This company has no customer account on cygfinance.com, so it has no
          rules.
        </CardContent>
      </Card>
    );
  }

  const hint = SECTIONS.find((s) => s.key === section)!.hint;

  return (
    <div className="flex flex-col gap-4 max-w-5xl">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Customer rules</h2>
            {!canEdit && (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <Eye size={12} /> View only
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            How this customer's bookkeeping is filed on cygfinance.com.
            {canEdit && " A change re-files their existing rows right away."}
          </p>
        </div>
        <div className="sm:w-64 shrink-0">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={
              section === "items" ? "Search receipt items" : "Search names"
            }
            className="h-8 text-sm"
          />
        </div>
      </div>

      {/* ── Section switcher ── */}
      <div className="flex gap-1 rounded-lg bg-muted p-1 w-full sm:w-fit overflow-x-auto [scrollbar-width:none]">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setSection(s.key)}
            className={cn(
              "flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              section === s.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {s.label}
            <span
              className={cn(
                "rounded-full px-1.5 text-xs tabular-nums",
                section === s.key
                  ? "bg-teal-100 text-teal-800"
                  : "bg-background/70",
              )}
            >
              {counts[s.key]}
            </span>
          </button>
        ))}
      </div>

      <Card className="py-0 gap-0">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
          <p className="text-xs text-muted-foreground">{hint}</p>
          {canEdit && section !== "split" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                openDraft({
                  section: section === "items" ? "items" : "names",
                  mode: "add",
                  key: "",
                  name: "",
                  category: KEEP,
                })
              }
            >
              <Plus size={14} /> Add rule
            </Button>
          )}
        </div>
        {section === "list" && (
          // step8 (2026-12-03): laid out as QuickBooks lists its payees; the parent / sub-name
          // list only when QuickBooks cannot be read.
          <PayeesPanel
            companyId={companyId}
            canEdit={canEdit}
            q={q}
            categories={data.categories.map((c) => c.name)}
            fallback={
              <CustomerNamesPanel
                companyId={companyId}
                canEdit={canEdit}
                pages={namePages}
                searching={!!q}
                rules={data.names}
                categories={data.categories.map((c) => c.name)}
                onEdit={editName}
                onRemoveRule={(r) => askRemove({ section: "names", rule: r })}
              />
            }
          />
        )}
        <div className="min-w-0">
          {section === "list" && orphanRules.length > 0 && (
            <>
              <p className="border-t px-4 py-2 text-xs font-medium text-muted-foreground">
                Rules for names with no transactions yet
              </p>
              <NameRulesTable
                rules={orphanRules}
                canEdit={canEdit}
                searching={!!q}
                onEdit={editName}
                onRemove={(r) => askRemove({ section: "names", rule: r })}
              />
            </>
          )}
          {section === "split" && (
            <SplitRulesPanel
              companyId={companyId}
              tax={nameHead?.tax}
              categories={data.categories.map((c) => c.name)}
              canEdit={canEdit}
            />
          )}
          {section === "items" && (
            <ReceiptItemsPanel
              companyId={companyId}
              canEdit={canEdit}
              pages={itemPages}
              searching={!!q}
              rules={data.items}
              onEdit={(itemKey, category) =>
                openDraft({
                  section: "items",
                  mode: "edit",
                  key: itemKey,
                  name: "",
                  category,
                })
              }
              onRemove={(r) => askRemove({ section: "items", rule: r })}
            />
          )}
        </div>
      </Card>

      {draft && (
        <RuleDialog
          draft={draft}
          categories={data.categories}
          pending={change.isPending}
          error={change.error instanceof Error ? change.error.message : null}
          onChange={setDraft}
          onCancel={() => setDraft(null)}
          onSave={save}
        />
      )}

      <Dialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove this rule?</DialogTitle>
            <DialogDescription>
              {removing?.section === "items"
                ? `"${removing.rule.itemKey}" goes back to the category the system picks for it.`
                : `The customer's rows for "${removing?.rule.matchKey ?? ""}" go back to how the system read them.`}
            </DialogDescription>
          </DialogHeader>
          {change.error instanceof Error && removing && (
            <p className="text-sm text-destructive">{change.error.message}</p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={change.isPending}
              onClick={remove}
            >
              {change.isPending ? "Removing…" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

