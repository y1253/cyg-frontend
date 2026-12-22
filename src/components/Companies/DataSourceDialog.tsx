import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  DATA_SOURCE_KINDS,
  DATA_SOURCE_KIND_LABEL,
  type DataSource,
  type DataSourceKind,
} from '@/api/dataSources';
import { useDataSourceActions } from '@/hooks/companies/useDataSourceActions';
import { useLinks } from '@/hooks/companies/useLinks';

/** The Select's "no login" value (base-ui wants a string, never ''). */
const NO_LINK = 'none';

export function DataSourceDialog({
  companyId,
  source,
  onClose,
}: {
  companyId: number;
  source: DataSource | null;
  onClose: () => void;
}) {
  const links = useLinks(companyId);
  const { create, update } = useDataSourceActions(companyId);
  const [kind, setKind] = useState<DataSourceKind>(source?.kind ?? 'BOOKS');
  const [system, setSystem] = useState(source?.system ?? '');
  const [details, setDetails] = useState(source?.details ?? '');
  const [linkId, setLinkId] = useState<string>(
    source?.linkId ? String(source.linkId) : NO_LINK,
  );
  const saving = create.isPending || update.isPending;
  const error = (create.error ?? update.error) as Error | null;

  const kindItems = Object.fromEntries(
    DATA_SOURCE_KINDS.map((k) => [k, DATA_SOURCE_KIND_LABEL[k]]),
  );
  const linkItems: Record<string, string> = {
    [NO_LINK]: 'No login',
    ...Object.fromEntries((links.data ?? []).map((l) => [String(l.id), l.label])),
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!system.trim()) return;
    const input = {
      kind,
      system: system.trim(),
      details: details.trim(),
      linkId: linkId === NO_LINK ? null : Number(linkId),
    };
    const done = { onSuccess: onClose };
    if (source) update.mutate({ id: source.id, input }, done);
    else create.mutate(input, done);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={save} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{source ? 'Edit' : 'Add'} where the data is</DialogTitle>
            <DialogDescription>
              Say exactly where it is — the AI agent follows this to answer questions, also
              on the phone.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label className="text-xs">What</Label>
              <Select
                items={kindItems}
                value={kind}
                onValueChange={(v) => setKind((v as DataSourceKind) ?? kind)}
              >
                <SelectTrigger size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DATA_SOURCE_KINDS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {DATA_SOURCE_KIND_LABEL[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs" htmlFor="data-source-system">
                System
              </Label>
              <Input
                id="data-source-system"
                className="h-8 text-sm"
                placeholder="QuickBooks Online"
                value={system}
                maxLength={191}
                onChange={(e) => setSystem(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs" htmlFor="data-source-details">
              Where exactly
            </Label>
            <Textarea
              id="data-source-details"
              rows={3}
              maxLength={5000}
              placeholder="Company CYG INC — invoices under Sales → Invoices, customers under Sales → Customers"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Login that opens it</Label>
            <Select
              items={linkItems}
              value={linkId}
              onValueChange={(v) => setLinkId(v ?? NO_LINK)}
            >
              <SelectTrigger size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(linkItems).map(([v, label]) => (
                  <SelectItem key={v} value={v}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">From the company's Links tab.</p>
          </div>
          {error && <p className="text-sm text-destructive">{error.message}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !system.trim()}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
