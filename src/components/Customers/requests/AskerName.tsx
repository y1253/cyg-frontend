import { Link } from 'react-router-dom';
import type { FeatureRequest } from '@/api/featureRequests';
import { Badge } from '@/components/ui/badge';

interface AskerNameProps {
  asker: FeatureRequest['customers'][number];
}

/**
 * 2026-12-13: who asked — a customer (their page) or a staff member (their user page, with a
 * Staff badge; staff report from the internal app's bug button).
 */
export function AskerName({ asker }: AskerNameProps) {
  if (asker.customer)
    return (
      <Link to={`/admin/customers/${asker.customer.id}`} className="font-medium text-foreground hover:underline">
        {asker.customer.name}
      </Link>
    );
  if (!asker.user) return <span className="font-medium text-foreground">Someone</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Link to={`/admin/users/${asker.user.id}`} className="font-medium text-foreground hover:underline">
        {asker.user.name}
      </Link>
      <Badge variant="outline" className="border-teal-200 bg-teal-50 px-1 py-0 text-[10px] text-teal-700">
        Staff
      </Badge>
    </span>
  );
}
