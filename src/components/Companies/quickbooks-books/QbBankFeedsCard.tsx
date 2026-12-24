import { useState } from 'react';
import { CalendarDays, Landmark, Loader2, Plus, RefreshCw, Unplug } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { QbBankItem } from '@/api/quickbooksBooks';
import { useConnectQbBank } from '@/hooks/quickbooks-books/useConnectQbBank';
import { useDisconnectQbBank } from '@/hooks/quickbooks-books/useDisconnectQbBank';
import { useQbBanks } from '@/hooks/quickbooks-books/useQbBanks';
import { useSyncQbBank } from '@/hooks/quickbooks-books/useSyncQbBank';
import { QbBankSetupDialog } from './QbBankSetupDialog';
import { QbCustomerBanks } from './QbCustomerBanks';

const isSetUp = (i: QbBankItem) => i.accounts.some((a) => a.startDate);

function ItemBadge({ item }: { item: QbBankItem }) {
  if (item.status === 'LOGIN_REQUIRED') return <Badge variant="destructive">Sign-in needed</Badge>;
  if (item.status === 'ERROR') return <Badge variant="destructive">Error</Badge>;
  if (!isSetUp(item)) return <Badge variant="secondary">Setup needed</Badge>;
  if (item.syncing) return <Badge variant="secondary">Syncing…</Badge>;
  return <Badge className="bg-[#3BBFB4] text-white hover:bg-[#3BBFB4]">Connected</Badge>;
}

/**
 * step9 (2026-12-24): the company's OWN bank connections, for its QuickBooks books — every new
 * transaction is named by the company's rules and entered in QuickBooks. ADMIN connects.
 */
export function QbBankFeedsCard({
  companyId,
  canConnect,
}: {
  companyId: number;
  canConnect: boolean;
}) {
  const banks = useQbBanks(companyId);
  const { connect, busy, error } = useConnectQbBank(companyId);
  const sync = useSyncQbBank(companyId);
  const disconnect = useDisconnectQbBank(companyId);
  const [setupId, setSetupId] = useState<number | null>(null);
  const [removing, setRemoving] = useState<QbBankItem | null>(null);
  const items = banks.data?.items.filter((i) => i.status !== 'REMOVED') ?? [];
  const settingUp = items.find((i) => i.id === setupId);
  const start = async (itemId?: number) => {
    const id = await connect(itemId);
    if (id && !itemId) setSetupId(id);
  };
  const nameOf = (id: string | null) =>
    banks.data?.choices.find((c) => c.id === id)?.name ?? 'an account QuickBooks no longer has';
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex flex-col gap-0.5">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Landmark className="size-4 text-[#3BBFB4]" /> Bank feeds
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            New transactions of these banks are entered in this company&rsquo;s QuickBooks.
          </p>
        </div>
        {canConnect && banks.data?.configured && (
          <Button size="sm" disabled={busy !== null} onClick={() => void start()}>
            {busy === 'new' ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Connect bank
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {banks.isLoading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : banks.isError ? (
          <p className="text-destructive">{(banks.error as Error).message}</p>
        ) : !items.length ? (
          <p className="text-muted-foreground">
            No bank connected for QuickBooks{canConnect ? '.' : ' — an admin can connect one.'}
          </p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="rounded-md border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <ItemBadge item={item} />
                <span className="font-medium">{item.institutionName ?? 'Bank'}</span>
                {item.lastSyncAt && (
                  <span className="text-xs text-muted-foreground">
                    synced {new Date(item.lastSyncAt).toLocaleString()}
                  </span>
                )}
                {canConnect && (
                  <div className="ml-auto flex flex-wrap items-center gap-1">
                    {item.status !== 'ACTIVE' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() => void start(item.id)}
                      >
                        {busy === item.id && <Loader2 className="size-4 animate-spin" />}
                        Sign in again
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant={isSetUp(item) ? 'ghost' : 'default'}
                      title="First day and QuickBooks account"
                      onClick={() => setSetupId(item.id)}
                    >
                      <CalendarDays className="size-4" />
                      {!isSetUp(item) && 'Account setup'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Refresh now"
                      disabled={sync.isPending || item.syncing}
                      onClick={() => sync.mutate(item.id)}
                    >
                      <RefreshCw
                        className={sync.isPending || item.syncing ? 'size-4 animate-spin' : 'size-4'}
                      />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-muted-foreground"
                      onClick={() => setRemoving(item)}
                    >
                      <Unplug className="size-4" /> Disconnect
                    </Button>
                  </div>
                )}
              </div>
              {item.error && (
                <p className="mt-1 text-xs break-words text-destructive">{item.error}</p>
              )}
              <div className="mt-2 divide-y">
                {item.accounts.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 py-1">
                    <div className="min-w-0">
                      <span className="font-medium">{a.name}</span>
                      {a.mask && <span className="ml-1 text-muted-foreground">••{a.mask}</span>}
                      <div className="text-xs text-muted-foreground">
                        {a.startDate && a.qboAccountId
                          ? `To ${nameOf(a.qboAccountId)} from ${a.startDate}`
                          : 'Not sent to QuickBooks'}
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      {a.currentBalance === null
                        ? '—'
                        : `${a.currentBalance.toFixed(2)} ${a.currency ?? ''}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
        {sync.isError && (
          <p className="text-xs text-destructive">{(sync.error as Error).message}</p>
        )}
        <QbCustomerBanks companyId={companyId} />
      </CardContent>

      {settingUp && banks.data && (
        <QbBankSetupDialog
          key={settingUp.id}
          companyId={companyId}
          item={settingUp}
          banks={banks.data}
          onClose={() => setSetupId(null)}
        />
      )}
      <Dialog open={removing !== null} onOpenChange={(o) => !o && setRemoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect {removing?.institutionName ?? 'this bank'}?</DialogTitle>
            <DialogDescription>
              Its new transactions are no longer entered in QuickBooks. Those already there stay.
              Connecting it again is a new sign-in.
            </DialogDescription>
          </DialogHeader>
          {disconnect.isError && (
            <p className="text-sm text-destructive">{(disconnect.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={disconnect.isPending}
              onClick={() =>
                removing && disconnect.mutate(removing.id, { onSuccess: () => setRemoving(null) })
              }
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
