import type { CustomerSubscriptionRow } from '@/api/customerBilling';
import { Badge } from '@/components/ui/badge';
import { ACCESS } from './billing-format';

interface AccessBadgeProps {
  row: Pick<CustomerSubscriptionRow, 'access'>;
}

export function AccessBadge({ row }: AccessBadgeProps) {
  const a = ACCESS[row.access];
  return (
    <Badge variant="outline" className={a.className}>
      {a.label}
    </Badge>
  );
}
