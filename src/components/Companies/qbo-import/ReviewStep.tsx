import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type ImportAction, type ImportSnapshot } from '@/api/qboImport';
import { QuestionCard } from './QuestionCard';
import { AiPanel } from './AiPanel';
import { RulesSummary } from './RulesSummary';

export function ReviewStep({
  s,
  sending,
  send,
}: {
  s: ImportSnapshot;
  sending: boolean;
  send: (cmd: ImportAction) => Promise<void>;
}) {
  const open = s.questions.filter((q) => !q.answer);
  const fixCount = s.historyFix.recategorize + s.historyFix.toMix;
  const activeNames = s.names.filter(
    (n) => !n.skip && (n.aliases.length || n.split || (n.category && !n.keepCategory)),
  );
  const activeDescriptions = s.descriptions.filter((d) => !d.skip);

  return (
    <div className="flex flex-col gap-5">
      {s.stats && (
        <p className="text-sm text-muted-foreground">
          {s.stats.qboTransactions} QuickBooks transactions
          {s.since ? ` since ${s.since}` : ''}, {s.stats.matched} matched to bank rows ·{' '}
          {s.stats.payees} payees.
        </p>
      )}

      {s.aiAvailable && <AiPanel s={s} sending={sending} send={send} />}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            Questions{' '}
            <span className="font-normal text-muted-foreground">
              {s.questions.length - open.length} of {s.questions.length} answered
            </span>
          </h3>
          {open.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={sending}
              onClick={() => void send({ action: 'answer-rest' })}
            >
              Use the suggested answer for the rest
            </Button>
          )}
        </div>
        {s.questions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing to ask — QuickBooks&rsquo; history is consistent.
          </p>
        ) : (
          s.questions.map((q) => (
            <QuestionCard key={q.id} q={q} disabled={sending} send={send} />
          ))
        )}
      </section>

      <RulesSummary names={activeNames} descriptions={activeDescriptions} />

      {fixCount > 0 && (
        <p className="rounded-md border p-3 text-sm">
          QuickBooks&rsquo; history{s.since ? ` since ${s.since}` : ''} is fixed too:
          <span className="block text-xs text-muted-foreground">
            {s.historyFix.recategorize > 0 &&
              `${s.historyFix.recategorize} transaction(s) moved to the name's category. `}
            {s.historyFix.toMix > 0 &&
              `${s.historyFix.toMix} transaction(s) of split names moved to their “-mix” payee.`}
          </span>
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Button
          className="self-start"
          disabled={sending || s.aiBusy || open.length > 0}
          onClick={() => void send({ action: 'apply' })}
        >
          {sending && <Loader2 className="size-4 animate-spin" />}
          {s.turnOn ? 'Save the rules and turn on' : 'Save the rules'}
        </Button>
        {(open.length > 0 || s.aiBusy) && (
          <p className="text-xs text-muted-foreground">
            {s.aiBusy
              ? 'Waiting for the AI to finish checking…'
              : `Answer the ${open.length} open question${open.length === 1 ? '' : 's'} first.`}
          </p>
        )}
      </div>
    </div>
  );
}
