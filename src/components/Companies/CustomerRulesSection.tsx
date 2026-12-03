import { useMemo, useState, type ReactNode } from "react";
import { ArrowRight, Eye, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCustomerRules } from "@/hooks/useCustomerRules";
import {
  useChangeCustomerRule,
  type CustomerRuleChange,
} from "@/hooks/useChangeCustomerRule";
import type {
  CustomerCategory,
  CustomerItemRule,
  CustomerNameRule,
} from "@/api/customerRules";
import { cn } from "@/lib/utils";
import { useDebounced } from "@/hooks/useDebounced";
import { useItemsPages, useNamesPages } from "@/hooks/useCustomerRulesPages";
import { PayeesPanel } from "./PayeesPanel";
import { CustomerNamesPanel } from "./CustomerNamesPanel";
import { ReceiptItemsPanel } from "./ReceiptItemsPanel";
import { SplitRulesPanel } from "./SplitRules";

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

const TYPE_LABELS: Record<string, string> = {
  INCOME: "Income",
  EXPENSE: "Expenses",
  ASSET: "Assets",
  LIABILITY: "Liabilities",
  EQUITY: "Equity",
};

/** The `Select` value for "leave the category as it is" (base-ui wants a string). */
const KEEP = "__keep__";

/** What the edit dialog is working on. */
type Draft = {
  section: "names" | "items";
  mode: "add" | "edit";
  key: string;
  name: string;
  category: string;
  /** step11 part 5: a name with sub-names — rename only. */
  renameOnly?: boolean;
};

type Removing =
  | { section: "names"; rule: CustomerNameRule }
  | { section: "items"; rule: CustomerItemRule };

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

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
function RuleRow({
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

function NameRulesTable({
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

function RuleDialog({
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
