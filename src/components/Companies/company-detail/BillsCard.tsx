import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface BillsCardProps {
  /** `company.trackOpenBills` — null = the customer has not answered. */
  trackOpenBills: boolean | null;
  isAdmin: boolean;
  saving: boolean;
  /** Called only when the picked answer differs from the current one. */
  onChange: (value: boolean | null) => void;
}

// ─── Bills card ───────────────────────────────────────────────────────────────

/** Bills — answered by the customer at registration, editable here. */
export function BillsCard({ trackOpenBills, isAdmin, saving, onChange }: BillsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Bills</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="text-sm">Track open (unpaid) bills?</p>
        <p className="text-xs text-muted-foreground">
          A bill with nothing written on it saying it was paid is treated as open until the
          customer says otherwise.
        </p>
        {isAdmin ? (
          <div className="flex flex-wrap gap-2">
            {([
              { value: true, label: 'Yes' },
              { value: false, label: 'No' },
              { value: null, label: 'Not answered' },
            ] as const).map(({ value, label }) => (
              <Button
                key={label}
                size="sm"
                variant={trackOpenBills === value ? 'default' : 'outline'}
                disabled={saving}
                onClick={() =>
                  trackOpenBills !== value &&
                  onChange(value)
                }
              >
                {label}
              </Button>
            ))}
          </div>
        ) : (
          <p className="text-sm font-medium">
            {trackOpenBills === true ? 'Yes' : trackOpenBills === false ? 'No' : 'Not answered'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
