import { useMemo, useState } from 'react';
import { GripVertical, Loader2, Pencil, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SearchInput } from '@/components/ui/SearchInput';
import type { QbProduct } from '@/api/quickbooksReceipts';
import { useChangeQbProduct } from '@/hooks/quickbooks-books/useChangeQbProduct';
import { useQbProducts } from '@/hooks/quickbooks-books/useQbProducts';
import { useQbStatus } from '@/hooks/quickbooks-books/useQbStatus';
import { usePointerDrag } from '@/lib/pointer-drag';
import { cn } from '@/lib/utils';
import { QbProductDialog } from './QbProductDialog';
import { money } from './receipt-form';

/**
 * Request #70 (2026-12-29): every product of the company's receipts and the category it is
 * always filed under — stronger than its store's. Dragged onto another = one product.
 */
export function QbProductsSection({ companyId, canEdit }: { companyId: number; canEdit: boolean }) {
  const products = useQbProducts(companyId);
  const change = useChangeQbProduct(companyId);
  const job = useQbStatus(companyId).data?.job;
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<QbProduct | null>(null);
  const [merging, setMerging] = useState<{ from: QbProduct; into: QbProduct } | null>(null);
  const all = useMemo(() => products.data ?? [], [products.data]);
  const q = search.trim().toLowerCase();
  const rows = q
    ? all.filter((p) =>
        [p.name, p.category, p.usual, ...p.merged.map((m) => m.name)].some((t) =>
          t?.toLowerCase().includes(q),
        ),
      )
    : all;
  const { drag, start, ghost } = usePointerDrag<QbProduct>({
    refuse: (from, key) =>
      !all.some((p) => String(p.id) === key)
        ? 'Drop it on another product'
        : String(from.id) === key
          ? 'Same product'
          : null,
    onDrop: (from, key) => {
      change.reset();
      setMerging({ from, into: all.find((p) => String(p.id) === key)! });
    },
  });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        The products of this company&rsquo;s receipts. A product with a rule always goes in its
        category, whatever store it is from.
        {canEdit && ' Drag one onto another to make them one product.'}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full max-w-sm">
          <SearchInput value={search} onChange={setSearch} placeholder="Search product, category…" />
        </div>
        <span className="text-xs text-muted-foreground">{rows.length} products</span>
        {job && (
          <span className="ml-auto text-xs text-muted-foreground">
            {job.label}… {job.done} of {job.total}
          </span>
        )}
      </div>
      {ghost}
      {change.isError && !merging && (
        <p className="text-sm text-destructive">{(change.error as Error).message}</p>
      )}
      {products.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : products.isError ? (
        <p className="text-sm text-destructive">{(products.error as Error).message}</p>
      ) : !rows.length ? (
        <p className="text-sm text-muted-foreground">
          {q ? 'Nothing matches.' : 'No products yet: they come from the receipts of this company.'}
        </p>
      ) : (
        <ul className="divide-y rounded-md border">
          {rows.map((p) => (
            <li
              key={p.id}
              data-drop-key={p.id}
              className={cn(
                'flex min-w-0 items-start gap-2 px-3 py-2 text-sm',
                drag?.over === String(p.id) &&
                  drag.item.id !== p.id &&
                  'bg-teal-50 ring-1 ring-teal-400 ring-inset',
              )}
            >
              {canEdit && (
                <span
                  onPointerDown={start(p, p.name)}
                  title="Drag onto another product to merge"
                  className="mt-0.5 shrink-0 cursor-grab touch-none text-muted-foreground select-none hover:text-foreground"
                >
                  <GripVertical className="size-4" />
                </span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-medium break-words">{p.name}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  {p.category ? (
                    <Badge variant="secondary" className="font-normal">
                      Always {p.category}
                      {canEdit && (
                        <button
                          type="button"
                          title="Remove the rule"
                          aria-label={`Remove the rule of ${p.name}`}
                          disabled={change.isPending}
                          onClick={() => change.mutate({ action: 'remove', id: p.id })}
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="font-normal">
                      {p.usual ? `${p.usual} — no rule yet` : 'No rule yet'}
                    </Badge>
                  )}
                  {p.merged.map((m) => (
                    <Badge key={m.id} variant="outline" className="font-normal">
                      + {m.name}
                      {canEdit && (
                        <button
                          type="button"
                          title="Make it its own product again"
                          aria-label={`Separate ${m.name}`}
                          disabled={change.isPending}
                          onClick={() => change.mutate({ action: 'remove', id: m.id })}
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </Badge>
                  ))}
                </span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="tabular-nums">{money(p.total)}</span>
                <span className="text-xs text-muted-foreground">
                  {p.lines} {p.lines === 1 ? 'line' : 'lines'}
                </span>
              </div>
              {canEdit && (
                <Button
                  size="icon-sm"
                  variant="ghost"
                  title="Change its name or category"
                  onClick={() => setEditing(p)}
                >
                  <Pencil className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <QbProductDialog companyId={companyId} product={editing} onClose={() => setEditing(null)} />
      )}
      <Dialog open={!!merging} onOpenChange={(o) => !o && !change.isPending && setMerging(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="break-words">
              Merge {merging?.from.name} into {merging?.into.name}?
            </DialogTitle>
            <DialogDescription>
              {merging &&
                (merging.into.category || merging.from.category
                  ? `Both always go in ${merging.into.category ?? merging.from.category} from now on. `
                  : 'They share one rule from now on. ')}
              What is in QuickBooks already stays as it is.
            </DialogDescription>
          </DialogHeader>
          {change.isError && (
            <p className="text-sm text-destructive">{(change.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={change.isPending} onClick={() => setMerging(null)}>
              Cancel
            </Button>
            <Button
              disabled={change.isPending}
              onClick={() =>
                merging &&
                change.mutate(
                  { action: 'merge', fromId: merging.from.id, intoId: merging.into.id },
                  { onSuccess: () => setMerging(null) },
                )
              }
            >
              {change.isPending && <Loader2 className="size-4 animate-spin" />} Merge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
