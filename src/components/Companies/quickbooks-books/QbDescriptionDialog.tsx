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
import type { QbDescription, QbOptions, QbRule } from '@/api/quickbooksBooks';
import { useAddQbRule } from '@/hooks/quickbooks-books/useAddQbRule';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useEditQbRule } from '@/hooks/quickbooks-books/useEditQbRule';
import { useMoveQbRule } from '@/hooks/quickbooks-books/useMoveQbRule';
import { useQbRuleMovePreview } from '@/hooks/quickbooks-books/useQbRuleMovePreview';
import { EMPTY_FIELD_STATE } from './qb-field-state';
import { QbNewNameSettings } from './QbNewNameSettings';
import { newNameSettings, type QbNameType, type QbNewNameForm } from './qb-new-name';

/**
 * A bank description that belongs to this name: a new one, or `rule` changed. Request #67: or
 * given to another name, its transactions moved there in QuickBooks.
 */
export function QbDescriptionDialog({
  companyId,
  row,
  rule,
  names,
  options,
  primaryName,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  rule: QbDescription | null;
  /** The names of QuickBooks, to pick from. */
  names: string[];
  /** Request #79: the lists a new name's settings are picked from; null = no settings. */
  options: QbOptions | null;
  /** Which name of the business gets a shared description. */
  primaryName?: string;
  onClose: () => void;
}) {
  const add = useAddQbRule(companyId);
  const edit = useEditQbRule(companyId);
  const move = useMoveQbRule(companyId);
  const [name, setName] = useState(row.name);
  const wanted = name.trim();
  const moving = !!rule && !!wanted && wanted !== row.name;
  const asked = useDebounced(wanted, 400);
  const preview = useQbRuleMovePreview(companyId, rule?.id ?? 0, moving ? asked : '');
  /** The answer is about what is typed now. */
  const plan = moving && asked === wanted ? preview.data : undefined;
  const saving = moving ? move : rule ? edit : add;
  // Request #79: a new name is made with these (the old name's type to start).
  const [settings, setSettings] = useState<QbNewNameForm>({
    type: (['Vendor', 'Customer', 'Employee'].includes(row.type ?? '')
      ? row.type
      : 'Vendor') as QbNameType,
    category: null,
    fields: EMPTY_FIELD_STATE,
  });
  const withSettings = !!plan?.isNew && !!options;
  const [text, setText] = useState(rule?.text ?? '');
  const [matchType, setMatchType] = useState<'CONTAINS' | 'DESCRIPTION'>(rule?.kind ?? 'CONTAINS');
  const [only, setOnly] = useState(false);
  // Another business has it: asked before it is taken away.
  const taken = isApiStatus(saving.error, 409) && saving.error.message.includes('already has');
  const textChanged = !!rule && (text.trim() !== rule.text || matchType !== rule.kind || only);
  const save = (take: boolean) => {
    if (moving) {
      if (plan)
        move.mutate(
          {
            ruleId: rule.id,
            name: wanted,
            ...(withSettings ? { settings: newNameSettings(settings, options!) } : {}),
          },
          { onSuccess: onClose },
        );
      return;
    }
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="break-words">Bank description for {row.name}</DialogTitle>
          <DialogDescription>
            {row.leftover
              ? `This name has one for each category now, so new bank transactions that match go to its primary name${primaryName ? `, ${primaryName}` : ''}.`
              : 'New bank transactions that match get this name.'}{' '}
            {moving
              ? 'The ones it already gave the old name move too.'
              : 'Transactions already in QuickBooks stay as they are.'}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save(false);
          }}
        >
          {rule && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="qb-rule-owner">Belongs to</Label>
              <Input
                id="qb-rule-owner"
                list="qb-rule-owners"
                autoComplete="off"
                maxLength={100}
                value={name}
                disabled={textChanged || move.isPending}
                onChange={(e) => {
                  setName(e.target.value);
                  move.reset();
                }}
              />
              <datalist id="qb-rule-owners">
                {names.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
              {!moving && (
                <p className="text-xs text-muted-foreground">
                  {textChanged
                    ? 'Save the text first, then it can be given to another name.'
                    : 'Wrong name? Pick another one, or write a new one.'}
                </p>
              )}
              {moving && !plan && !preview.isError && (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" /> Checking what moves…
                </p>
              )}
              {plan && (
                <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                  {plan.isNew && <li>{plan.name} is new: it is made in QuickBooks.</li>}
                  <li>
                    {!plan.moves
                      ? 'No transaction has to move.'
                      : withSettings
                        ? `${plan.moves} transaction${plan.moves === 1 ? ' moves' : 's move'} to it in QuickBooks with the settings below.`
                        : `${plan.moves} transaction${plan.moves === 1 ? ' moves' : 's move'} to it in QuickBooks, each keeping its category. Several categories make one name for each.`}
                  </li>
                  {plan.stays.map((s) => (
                    <li key={s.why} className="text-muted-foreground">
                      {s.count} {s.count === 1 ? 'stays' : 'stay'}: {s.why}
                    </li>
                  ))}
                </ul>
              )}
              {moving && preview.isError && (
                <p className="text-sm text-destructive">{(preview.error as Error).message}</p>
              )}
            </div>
          )}
          {withSettings && (
            <QbNewNameSettings
              companyId={companyId}
              options={options!}
              value={settings}
              onChange={setSettings}
              disabled={move.isPending}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={matchType === 'CONTAINS' ? 'default' : 'outline'}
              disabled={moving}
              onClick={() => setMatchType('CONTAINS')}
            >
              Contains this text
            </Button>
            <Button
              type="button"
              size="sm"
              variant={matchType === 'DESCRIPTION' ? 'default' : 'outline'}
              disabled={moving}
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
              disabled={moving}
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
                disabled={moving}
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
              <Button
                type="submit"
                disabled={
                  saving.isPending || text.trim().length < 2 || (!!rule && !wanted) || (moving && !plan)
                }
              >
                {saving.isPending && <Loader2 className="size-4 animate-spin" />}{' '}
                {moving ? 'Move' : rule ? 'Save' : 'Add'}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
