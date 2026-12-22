import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface BillingStatProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: string;
}

export function BillingStat({ icon, label, value, tone }: BillingStatProps) {
  return (
    <Card className="py-0">
      <CardContent className="flex items-center gap-3 p-4">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', tone)}>{icon}</span>
        <div className="min-w-0">
          <p className="truncate text-xl leading-tight font-semibold tabular-nums">{value}</p>
          <p className="text-muted-foreground truncate text-xs">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
