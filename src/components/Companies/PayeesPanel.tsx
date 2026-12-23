import { useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, GripVertical, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { NamesFull, PayeeEntry, PayeeFilter, PayeeRow } from "@/api/customerNames";
import { useMergeCustomerNames } from '@/hooks/customer-rules/useMergeCustomerNames';
import { namesFullKey } from '@/hooks/customer-rules/customerNamesFull';
import { useAdoptPayee } from '@/hooks/customer-rules/useAdoptPayee';
import { usePayeesPages } from '@/hooks/customer-rules/usePayeesPages';
import { useInfiniteSentinel } from '@/hooks/common/useInfiniteSentinel';
import { mergePayeesPages } from "@/lib/payees-pages";
import { pickLabel, pickValue } from "@/lib/name-picks";
import { usePointerDrag } from "@/lib/pointer-drag";
import { cn } from "@/lib/utils";
import { bodyOf, label, mergeText, refusal, type End } from "./name-merge";
import { money } from "./customer-rules/money";
import { PayeeEntryEditor } from "./customer-rules/PayeeEntryEditor";
import { SeparatePayeeDialog } from "./customer-rules/SeparatePayeeDialog";

const CHIPS: Array<{ key: PayeeFilter; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "Customer", label: "Customers" },
  { key: "Vendor", label: "Vendors" },
  { key: "Employee", label: "Employees" },
];

const TYPE_STYLE: Record<string, string> = {
  Customer: "bg-sky-50 text-sky-800 ring-sky-200",
  Vendor: "bg-amber-50 text-amber-800 ring-amber-200",
  Employee: "bg-violet-50 text-violet-800 ring-violet-200",
};

const endOf = (e: PayeeEntry): End =>
  e.kind === "name"
    ? { kind: "name", name: e.name.name, wrapper: false, unclarified: false }
    : {
        kind: "sub",
        id: e.sub.id,
        name: e.sub.name,
        category: e.sub.category,
      };

/**
 * What a row is when merged: its one entry or, request #50, the whole name when it stands for
 * several categories of one name. Null = categories of different names (nothing to merge as one).
 */
const rowEnd = (r: PayeeRow): End | null => {
  if (r.entries.length === 1) return endOf(r.entries[0]);
  if (r.entries.length > 1 && r.wrapper)
    return { kind: "name", name: r.wrapper, wrapper: true, unclarified: false };
  return null;
};

/**
 * step8 (2026-12-03, user: "the internal system should look like QuickBooks and not show the
 * parent name and sub-name … only the customer system should show parent / child"): the Rules
 * tab's Names list laid out as QuickBooks lists its payees — one row per Customer / Vendor /
 * Employee by its QuickBooks name, and nothing else (part 2: "only the names which are in
 * QuickBooks"). A row opens the usual name editor on the name / sub-name behind it; a payee with
 * no transactions gets its book name first (`useAdoptPayee`), so it has every option too.
 * Renaming one renames the QuickBooks payee (the customer API, push on or off). Not connected →
 * `fallback` (the parent / sub-name list).
 */
export function PayeesPanel({
  companyId,
  canEdit,
  q,
  categories,
  fallback,
}: {
  companyId: number;
  canEdit: boolean;
  /** The section's (debounced) search. */
  q: string;
  categories: string[];
  fallback: ReactNode;
}) {
  const [type, setType] = useState<PayeeFilter>("ALL");
  const pages = usePayeesPages(companyId, q, type);
  const merged = useMemo(
    () => mergePayeesPages(pages.data?.pages ?? []),
    [pages.data],
  );
  const setSentinel = useInfiniteSentinel<HTMLLIElement>(pages);
  const merge = useMergeCustomerNames(companyId);
  const adopt = useAdoptPayee(companyId);
  const qc = useQueryClient();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [separating, setSeparating] = useState<PayeeRow | null>(null);
  const [merging, setMerging] = useState<{ from: End; to: End } | null>(null);

  /** Every row that stands for one name is a drag source and a drop target (`r:<key>`). */
  const ends = useMemo(() => {
    const map = new Map<string, End>();
    for (const r of merged?.rows ?? []) {
      const end = rowEnd(r);
      if (end) map.set(`r:${r.key}`, end);
    }
    return map;
  }, [merged]);
  const refuse = (from: End, key: string) => {
    const to = ends.get(key);
    return to ? refusal(from, to) : "Drop it on a name of this book";
  };
  const { drag, start, ghost } = usePointerDrag<End>({
    refuse,
    onDrop: (from, key) => {
      merge.reset();
      setMerging({ from, to: ends.get(key)! });
    },
  });

  if (pages.isLoading)
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Loading names…
      </p>
    );
  if (pages.error)
    return (
      <p className="py-8 text-center text-sm text-destructive">
        {pages.error instanceof Error
          ? pages.error.message
          : "Failed to load the names"}
      </p>
    );
  if (!merged) return <>{fallback}</>;
  if (!merged.connected)
    return (
      <>
        {merged.reason && (
          <p className="border-b px-4 py-2 text-xs text-muted-foreground">
            {merged.reason} The names are shown with their sub-names.
          </p>
        )}
        {fallback}
      </>
    );

  const { rows, data } = merged;
  const counts = pages.data?.pages[0]?.head?.counts ?? {};
  const toggle = (k: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const overKey = drag?.over ?? null;

  return (
    <div className="flex min-w-0 flex-col">
      {ghost}
      <div className="flex flex-wrap gap-1.5 border-b px-4 py-2">
        {CHIPS.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setType(c.key)}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
              type === c.key
                ? "border-teal-300 bg-teal-50 text-teal-800"
                : "bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {c.label}
            {counts[c.key] !== undefined && (
              <span className="ml-1 tabular-nums opacity-70">
                {counts[c.key]}
              </span>
            )}
          </button>
        ))}
      </div>
      <p className="border-b px-4 py-2 text-xs text-muted-foreground">
        As QuickBooks lists them — only its payees, each by its QuickBooks
        name. Open one to change it; a new name is sent to QuickBooks at once.
        {canEdit && " Drag one onto another (by its handle) to merge them."}
      </p>
      {!rows.length ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {q ? "No name matches." : "No names here."}
        </p>
      ) : (
        <ul className="divide-y">
          {rows.map((r) => {
            const dropKey = `r:${r.key}`;
            const end = ends.get(dropKey);
            const over = overKey === dropKey;
            const hint = drag && over ? refuse(drag.item, dropKey) : null;
            const isOpen = open.has(r.key);
            const adoptable = r.empty && !r.mix && !r.wrapper && canEdit;
            const adopting = adopt.isPending && adopt.variables === r.qboId;
            return (
              <li key={r.key}>
                <div
                  data-drop-key={end ? dropKey : undefined}
                  className={cn(
                    "flex min-w-0 items-start gap-2 px-4 py-2 text-sm transition-colors",
                    over && !hint && "bg-teal-50 ring-1 ring-inset ring-teal-400",
                    over && hint && "bg-muted",
                  )}
                >
                  {canEdit && end ? (
                    <span
                      onPointerDown={start(end, r.displayName)}
                      title="Drag onto another name to merge"
                      className="mt-0.5 shrink-0 cursor-grab touch-none select-none text-muted-foreground hover:text-foreground"
                    >
                      <GripVertical className="size-4" />
                    </span>
                  ) : (
                    <span
                      className="size-4 shrink-0"
                      title={
                        canEdit && r.entries.length > 1
                          ? "It stands for several names here, so it cannot be merged as one"
                          : undefined
                      }
                    />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (r.entries.length) return toggle(r.key);
                        // A payee with no transactions: make its book name, then open it.
                        if (!adoptable || adopt.isPending) return;
                        adopt.mutate(r.qboId, {
                          onSuccess: () =>
                            setOpen((s) => new Set(s).add(r.key)),
                        });
                      }}
                      className={cn(
                        "flex min-w-0 items-center gap-1 text-left font-medium",
                        !r.entries.length && !adoptable && "cursor-default",
                      )}
                    >
                      {adopting ? (
                        <Loader2 className="size-3.5 shrink-0 animate-spin" />
                      ) : (
                        (r.entries.length > 0 || adoptable) &&
                        (isOpen ? (
                          <ChevronDown className="size-3.5 shrink-0" />
                        ) : (
                          <ChevronRight className="size-3.5 shrink-0" />
                        ))
                      )}
                      <span className="truncate">{r.displayName}</span>
                    </button>
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      {hint ? (
                        <span className="text-foreground">{hint}</span>
                      ) : (
                        <>
                          <span
                            className={cn(
                              "rounded px-1.5 py-px font-medium ring-1 ring-inset",
                              TYPE_STYLE[r.type],
                            )}
                          >
                            {r.type}
                          </span>
                          {r.categories.map((c) => (
                            <span key={c} className="min-w-0 break-words">
                              {c}
                            </span>
                          ))}
                          {r.mix && (
                            <span>
                              One transaction in several categories
                            </span>
                          )}
                          {!r.entries.length && r.wrapper && (
                            <span>
                              Each category has its own name now — this one keeps
                              what was already in QuickBooks
                            </span>
                          )}
                          {!r.entries.length && !r.mix && !r.wrapper && (
                            <span>
                              No transactions in this book
                              {adoptable && " — open it to set it up"}
                            </span>
                          )}
                          {adopt.error instanceof Error &&
                            adopt.variables === r.qboId && (
                              <span className="text-destructive">
                                {adopt.error.message}
                              </span>
                            )}
                          {r.entries.length === 1 &&
                            entryChips(data, r.entries[0])}
                        </>
                      )}
                    </span>
                  </div>
                  {canEdit && !r.mix && r.wrapper && r.entries.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="shrink-0"
                      onClick={() => setSeparating(r)}
                    >
                      Separate in QuickBooks
                    </Button>
                  )}
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="tabular-nums">{money(r.total)}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {r.rows} row{r.rows === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
                {isOpen &&
                  r.entries.map((e) => (
                    <PayeeEntryEditor
                      key={e.kind === "sub" ? `s:${e.sub.id}` : `n:${e.name.name}`}
                      companyId={companyId}
                      entry={e}
                      titled={r.entries.length > 1}
                      data={data}
                      categories={categories}
                      canEdit={canEdit}
                    />
                  ))}
              </li>
            );
          })}
          {pages.hasNextPage && (
            <li
              ref={setSentinel}
              className="px-4 py-3 text-center text-xs text-muted-foreground"
            >
              {pages.isFetchingNextPage ? "Loading more names…" : " "}
            </li>
          )}
        </ul>
      )}

      <SeparatePayeeDialog
        companyId={companyId}
        row={separating}
        onClose={() => setSeparating(null)}
      />
      <Dialog
        open={!!merging}
        onOpenChange={(o) => !o && !merge.isPending && setMerging(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Merge {merging ? label(merging.from) : ""} into{" "}
              {merging ? label(merging.to) : ""}?
            </DialogTitle>
            <DialogDescription>
              {merging && mergeText(merging.from, merging.to).join(" ")}
            </DialogDescription>
          </DialogHeader>
          {merge.error instanceof Error && (
            <p className="text-sm text-destructive">{merge.error.message}</p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={merge.isPending}
              onClick={() => setMerging(null)}
            >
              Cancel
            </Button>
            <Button
              disabled={merge.isPending}
              onClick={() =>
                merging &&
                merge.mutate(bodyOf(merging.from, merging.to), {
                  onSuccess: () => {
                    setMerging(null);
                    void qc.invalidateQueries({
                      queryKey: namesFullKey(companyId),
                    });
                  },
                })
              }
            >
              {merge.isPending && <Loader2 className="size-4 animate-spin" />}
              {merge.isPending ? "Merging…" : "Merge"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** The settings a row shows folded: its split pick and column defaults. */
function entryChips(data: NamesFull, e: PayeeEntry): ReactNode {
  const ids = e.kind === "sub" ? e.sub.agencyIds : e.name.agencyIds;
  const follows = e.kind === "sub" && !e.sub.ownAgencies;
  const pick = pickLabel(data, pickValue(data, ids, follows));
  const defaults = data.columns.flatMap((c) => {
    const a = data.nameAnswers.find(
      (x) =>
        x.columnId === c.id &&
        (e.kind === "sub"
          ? x.subNameId === e.sub.id
          : x.subNameId === null && x.name === e.name.name),
    );
    return a?.value ? [`${c.name}: ${a.value}`] : [];
  });
  return (
    <>
      {pick && <span>Split: {pick}</span>}
      {defaults.map((d) => (
        <span key={d}>{d}</span>
      ))}
    </>
  );
}

