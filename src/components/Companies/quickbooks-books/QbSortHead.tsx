import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { TableHead } from '@/components/ui/table';
import type { QbSort } from '@/api/quickbooksBooks';
import { cn } from '@/lib/utils';

interface SortProps<T extends string> {
  by: T;
  label: string;
  value: QbSort<T>;
  onChange: (value: QbSort<T>) => void;
  /** The way it sorts on the first click. */
  first?: 'asc' | 'desc';
}

/** Sorts the whole list; clicked again, the other way. */
export function QbSortButton<T extends string>({
  by,
  label,
  value,
  onChange,
  first = 'asc',
}: SortProps<T>) {
  const on = value.sort === by;
  const Icon = !on ? ArrowUpDown : value.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 hover:underline"
      title={`Sort by ${label.toLowerCase()}`}
      onClick={() =>
        onChange({ sort: by, dir: !on ? first : value.dir === 'asc' ? 'desc' : 'asc' })
      }
    >
      {label} <Icon className={cn('size-3', !on && 'opacity-40')} />
    </button>
  );
}

/** A column title that sorts. */
export function QbSortHead<T extends string>({
  className,
  ...sort
}: SortProps<T> & { className?: string }) {
  const { by, value } = sort;
  return (
    <TableHead
      className={className}
      aria-sort={
        value.sort !== by ? 'none' : value.dir === 'asc' ? 'ascending' : 'descending'
      }
    >
      <QbSortButton {...sort} />
    </TableHead>
  );
}
