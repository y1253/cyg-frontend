import type { AiRuleStatus } from '@/api/aiRules';
import { useAiRules } from '@/hooks/ai-review/useAiRules';
import { Empty } from './Empty';
import { RuleRow } from './RuleRow';

interface RuleSectionProps {
  status: AiRuleStatus;
  title: string;
  empty: string;
}

export function RuleSection({ status, title, empty }: RuleSectionProps) {
  const { data: rules = [], isLoading, isError } = useAiRules(status);
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
        <span className="rounded-full bg-indigo-100 px-1.5 text-[11px] text-indigo-800">{rules.length}</span>
      </h3>
      {isError && <p className="text-sm text-destructive">Could not load the rules.</p>}
      {isLoading ? (
        <div className="h-14 animate-pulse rounded-xl bg-muted" />
      ) : !rules.length ? (
        <Empty>{empty}</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {rules.map((r) => (
            <RuleRow key={r.id} rule={r} />
          ))}
        </ul>
      )}
    </section>
  );
}
