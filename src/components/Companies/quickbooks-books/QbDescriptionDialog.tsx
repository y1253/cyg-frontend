import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { isApiStatus } from '@/api/client';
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
import type { QbDescription, QbRule } from '@/api/quickbooksBooks';
import { useAddQbRule } from '@/hooks/quickbooks-books/useAddQbRule';
import { useEditQbRule } from '@/hooks/quickbooks-books/useEditQbRule';

/** A bank description that belongs to this name: a new one, or `rule` changed. */
export function QbDescriptionDialog({
  companyId,
  row,
  rule,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  rule: QbDescription | null;
  onClose: () => void;
}) {
  const add = useAddQbRule(companyId);
  const edit = useEditQbRule(companyId);
  const saving = rule ? edit : add;
  const [text, setText] = useState(rule?.text ?? '');
  const [matchType, setMatchType] = useState<'CONTAINS' | 'DESCRIPTION'>(rule?.kind ?? 'CONTAINS');
  const [only, setOnly] = useState(false);
  // Another business has it: asked before it is taken away.
  const taken = isApiStatus(saving.error, 409) && saving.error.message.includes('already has');
  const save = (take: boolean) => {
    const body = { matchType, text: text.trim(), ...(take ? { take } : {}) };
    if (rule)
      edit.mutate(
        { ruleId: rule.id, ...body, ...(only && row.subNameId ? { onlySubNameId: row.subNameId } : {}) },
        { onSuccess: onClose },
      );
    else
      add.mutate(
        { ...body, nameId: row.nameId, ...(row.subNameId ? { subNameId: row.subNameId } : {}) },
        { onSuccess: onClose },
      );
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !saving.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words">Bank description for {row.name}</DialogTitle>
          <DialogDescription>
            New bank transactions that match get this name. Transactions already in QuickBooks stay
            as they are.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save(false);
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
              onChange={(e) => {
                setText(e.target.value);
                saving.reset();
              }}
            />
            <p className="text-xs text-muted-foreground">
              {matchType === 'DESCRIPTION'
                ? 'Numbers in it do not matter.'
                : 'A part of the description is enough, such as “bp pharma”.'}
            </p>
          </div>
          {rule?.shared && row.subNameId && (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={only}
                onChange={(e) => setOnly(e.target.checked)}
              />
              <span>
                Only for {row.name}
                <span className="block text-xs text-muted-foreground">
                  Now several names of this business share it, and the primary one gets the
                  transaction.
                </span>
              </span>
            </label>
          )}
          {saving.isError && (
            <p className="text-sm text-destructive">{(saving.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving.isPending}>
              Cancel
            </Button>
            {taken ? (
              <Button type="button" disabled={saving.isPending} onClick={() => save(true)}>
                Move it to {row.name}
              </Button>
            ) : (
              <Button type="submit" disabled={saving.isPending || text.trim().length < 2}>
                {saving.isPending && <Loader2 className="size-4 animate-spin" />}{' '}
                {rule ? 'Save' : 'Add'}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
