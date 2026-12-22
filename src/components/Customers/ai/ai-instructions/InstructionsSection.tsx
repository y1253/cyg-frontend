import { Bot } from 'lucide-react';
import { useAiInstructions } from '@/hooks/ai-review/useAiInstructions';
import { TARGET_LABELS } from './ai-instruction-labels';
import { Empty } from '@/components/Customers/ai/Empty';
import { InstructionRow } from './InstructionRow';
import { SectionTitle } from './SectionTitle';

export function InstructionsSection() {
  const { data = [], isLoading, isError } = useAiInstructions();
  const regular = data.filter((i) => !i.isStrong);
  const strong = data.filter((i) => i.isStrong);
  const targets = [...new Set(regular.map((i) => i.target))];
  return (
    <section className="flex flex-col gap-4">
      {isError && <p className="text-sm text-destructive">Could not load the instructions.</p>}
      {isLoading && <div className="h-14 animate-pulse rounded-xl bg-muted" />}
      {targets.map((t) => {
        const rows = regular.filter((i) => i.target === t);
        return (
          <div key={t}>
            <SectionTitle count={rows.length}>{TARGET_LABELS[t] ?? t}</SectionTitle>
            <ul className="flex flex-col gap-2">
              {rows.map((i) => (
                <InstructionRow key={i.id} instruction={i} />
              ))}
            </ul>
          </div>
        );
      })}
      {!!strong.length && (
        <div>
          <SectionTitle count={strong.length}>
            <Bot size={13} /> Strong AI
          </SectionTitle>
          <ul className="flex flex-col gap-2">
            {strong.map((i) => (
              <InstructionRow key={i.id} instruction={i} />
            ))}
          </ul>
        </div>
      )}
      {!isLoading && !data.length && (
        <Empty>No instructions in the database yet — the AI uses its built-in ones. Run the seed script.</Empty>
      )}
    </section>
  );
}
