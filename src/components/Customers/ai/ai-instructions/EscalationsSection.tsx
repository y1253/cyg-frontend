import { useAiEscalations } from '@/hooks/ai-review/useAiEscalations';
import { Empty } from '@/components/Customers/ai/Empty';
import { EscalationRow } from './EscalationRow';
import { SectionTitle } from './SectionTitle';

export function EscalationsSection() {
  const { data = [], isLoading, isError } = useAiEscalations();
  return (
    <section>
      <SectionTitle count={data.length}>Problems customers reported</SectionTitle>
      {isError && <p className="text-sm text-destructive">Could not load them.</p>}
      {isLoading ? (
        <div className="h-14 animate-pulse rounded-xl bg-muted" />
      ) : !data.length ? (
        <Empty>No customer has reported a mistake yet.</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.slice(0, 50).map((e) => (
            <EscalationRow key={e.id} escalation={e} />
          ))}
        </ul>
      )}
    </section>
  );
}
