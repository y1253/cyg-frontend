import { useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import type { QbRule } from '@/api/quickbooksBooks';
import { useAddQbRule } from '@/hooks/quickbooks-books/useAddQbRule';

/** A bank description that belongs to this name. */
export function QbAddRuleDialog({
  companyId,
  row,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  onClose: () => void;
}) {
  const add = useAddQbRule(companyId);
  const [text, setText] = useState('');
  const [matchType, setMatchType] = useState<'CONTAINS' | 'DESCRIPTION'>('CONTAINS');
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Bank description for {row.name}</DialogTitle>
          <DialogDescription>
            New bank transactions that match get this name. Transactions already in QuickBooks stay
            as they are.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            add.mutate(
              {
                matchType,
                text: text.trim(),
                nameId: row.nameId,
                ...(row.subNameId ? { subNameId: row.subNameId } : {}),
              },
              { onSuccess: onClose },
            );
          }}
        >
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={matchType === 'CONTAINS' ? 'default' : 'outline'}
              onClick={() => setMatchType('CONTAINS')}
            >
              Contains this text
            </Button>
            <Button
              type="button"
              size="sm"
              variant={matchType === 'DESCRIPTION' ? 'default' : 'outline'}
              onClick={() => setMatchType('DESCRIPTION')}
            >
              Exactly this description
            </Button>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qb-rule-text">The bank&rsquo;s text</Label>
            <Input
              id="qb-rule-text"
              autoFocus
              maxLength={191}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            {matchType === 'DESCRIPTION' && (
              <p className="text-xs text-muted-foreground">Numbers in it do not matter.</p>
            )}
          </div>
          {add.isError && (
            <p className="text-sm text-destructive">{(add.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={add.isPending || text.trim().length < 2}>
              {add.isPending && <Loader2 className="size-4 animate-spin" />} Add
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
