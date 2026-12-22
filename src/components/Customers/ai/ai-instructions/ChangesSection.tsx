import { useAiInstructionChanges } from '@/hooks/ai-review/useAiInstructionChanges';
import { ChangeRow } from './ChangeRow';
import { Empty } from '@/components/Customers/ai/Empty';
import { SectionTitle } from './SectionTitle';

export function ChangesSection() {
  const { data = [], isLoading, isError } = useAiInstructionChanges();
  const changes = data.filter((c) => c.by !== 'SEED');
  return (
    <section>
      <SectionTitle count={changes.length}>Changes</SectionTitle>
      {isError && <p className="text-sm text-destructive">Could not load the changes.</p>}
      {isLoading ? (
        <div className="h-14 animate-pulse rounded-xl bg-muted" />
      ) : !changes.length ? (
        <Empty>No instruction has been changed yet.</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {changes.slice(0, 50).map((c) => (
            <ChangeRow key={c.id} change={c} />
          ))}
        </ul>
      )}
    </section>
  );
}
