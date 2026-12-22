import { useState } from 'react';
import { Database, KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DATA_SOURCE_KIND_LABEL, type DataSource } from '@/api/dataSources';
import { useDataSourceActions } from '@/hooks/companies/useDataSourceActions';
import { useDataSources } from '@/hooks/companies/useDataSources';
import { DataSourceDialog } from './DataSourceDialog';

/**
 * step11 (2026-11-01): "Where the data is" — per company, where its books, invoices, bank
 * etc. live ("QuickBooks Online — company CYG INC, invoices under Sales → Invoices") and
 * the saved login that opens each. The AI agents read it first for any data question, and
 * on a phone call the owner's questions are answered from it. Management edits it.
 */
export function DataSourcesCard({
  companyId,
  canEdit,
}: {
  companyId: number;
  canEdit: boolean;
}) {
  const sources = useDataSources(companyId);
  const { remove } = useDataSourceActions(companyId);
  const [editing, setEditing] = useState<DataSource | 'new' | null>(null);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex flex-col gap-0.5">
          <CardTitle className="text-sm font-semibold">Where the data is</CardTitle>
          <p className="text-xs text-muted-foreground">
            Where this company keeps its books, invoices, bank and documents — the AI agent
            looks here first.
          </p>
        </div>
        {canEdit && (
          <Button size="sm" variant="outline" onClick={() => setEditing('new')}>
            <Plus className="size-4" /> Add
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {sources.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : sources.isError ? (
          <p className="text-sm text-destructive">{(sources.error as Error).message}</p>
        ) : !sources.data?.length ? (
          <p className="text-sm text-muted-foreground">
            Nothing saved yet{canEdit ? ' — add where the books and invoices are.' : '.'}
          </p>
        ) : (
          <ul className="flex flex-col divide-y">
            {sources.data.map((s) => (
              <li key={s.id} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0">
                <Database className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{DATA_SOURCE_KIND_LABEL[s.kind]}</Badge>
                    <span className="text-sm font-medium">{s.system}</span>
                    {s.linkLabel && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <KeyRound className="size-3" />
                        {s.linkLabel}
                      </span>
                    )}
                  </div>
                  {s.details && (
                    <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                      {s.details}
                    </p>
                  )}
                </div>
                {canEdit && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Edit"
                      onClick={() => setEditing(s)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(s.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {editing && (
        <DataSourceDialog
          companyId={companyId}
          source={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </Card>
  );
}
