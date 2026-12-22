import { cn } from '@/lib/utils';

/** A choice as cards with a sentence each — staff pick one at a glance. */
export function OptionCards<T extends string>({
  options,
  value,
  onChange,
  label,
  columns = 1,
}: {
  options: { value: T; label: string; hint: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  columns?: 1 | 2;
}) {
  return (
    <div
      className={cn('grid gap-2', columns === 2 && 'sm:grid-cols-2')}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((m) => (
        <button
          key={m.value}
          type="button"
          role="radio"
          aria-checked={value === m.value}
          onClick={() => onChange(m.value)}
          className={cn(
            'rounded-lg border px-3 py-2 text-left transition-colors',
            value === m.value
              ? 'border-[#3BBFB4] bg-[#3BBFB4]/10'
              : 'border-input hover:bg-muted/50',
          )}
        >
          <span className="block text-sm font-medium">{m.label}</span>
          <span className="block text-xs text-muted-foreground">{m.hint}</span>
        </button>
      ))}
    </div>
  );
}
