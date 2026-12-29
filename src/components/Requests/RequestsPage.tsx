import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lightbulb, Plus } from 'lucide-react';
import type { FeatureType } from '@/api/featureRequests';
import { INCOMPLETE, type StaffRequest } from '@/api/staffRequests';
import { Button } from '@/components/ui/button';
import { useStaffRequests } from '@/hooks/feature-requests/useStaffRequests';
import { ReportDialog } from './ReportDialog';
import { RequestCard } from './RequestCard';

type Filter = 'all' | 'bugs' | 'features' | 'open';

const FILTERS: Record<Filter, { label: string; test: (r: StaffRequest) => boolean }> = {
  all: { label: 'All', test: () => true },
  bugs: { label: 'Bugs', test: (r) => r.type === 'BUG' },
  features: { label: 'Features', test: (r) => r.type === 'FEATURE' },
  open: { label: 'Not complete', test: (r) => INCOMPLETE.includes(r.status) },
};

/**
 * 2026-12-13: "Building together" for staff — the bugs and suggestions this person reported
 * from the bug button, with where each stands (Submitted → Viewed → Complete), its place in
 * line, how many people asked (customers included — one shared pool), their own recordings
 * and files, and the team's note. Staff are never texted or emailed about a change: this
 * page is where they see it (a realtime push refreshes it).
 */
export function RequestsPage() {
  const requests = useStaffRequests();
  const all = requests.data ?? [];
  const [filter, setFilter] = useState<Filter>('all');
  const list = all.filter(FILTERS[filter].test);
  const [asking, setAsking] = useState<FeatureType | null>(null);
  // step8 (2026-12-20, request #36): `?request=<id>` (the link in every update message) opens
  // that request — scrolled to and ringed.
  const [params] = useSearchParams();
  const focusId = Number(params.get('request')) || null;
  const focusChat = params.get('chat') === '1';
  const focusShown = focusId !== null && list.some((r) => r.id === focusId);
  useEffect(() => {
    if (!focusShown) return;
    document.getElementById(`request-${focusId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusId, focusShown]);

  const newButton = (
    <Button onClick={() => setAsking('FEATURE')}>
      <Plus className="size-4" />
      New request
    </Button>
  );

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Building together</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Report a bug or suggest something new — typed, or by recording your screen. Follow each one here.
          </p>
        </div>
        {newButton}
      </div>

      {/* 2026-12-22 (request #44): every update goes to all staff, but this page lists only
          your own requests — say so instead of opening a page without it. */}
      {focusId !== null && requests.isSuccess && !all.some((r) => r.id === focusId) && (
        <p className="mb-3 rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
          Request #{focusId} was sent by a colleague — its details are in the message you got. This page lists
          only your own requests.
        </p>
      )}

      {requests.error ? (
        <p className="text-sm text-destructive">{requests.error.message}</p>
      ) : requests.isPending ? (
        <div className="space-y-2">
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : !all.length ? (
        <div className="rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-black/5">
          <Lightbulb className="mx-auto size-8 text-primary" />
          <p className="mt-3 font-medium">No requests yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Found a bug, or wish the app did something it doesn’t? Use the bug button in the corner — or start
            one here — and follow it on this page.
          </p>
          <div className="mt-5">{newButton}</div>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(Object.keys(FILTERS) as Filter[]).map((f) => (
              <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>
                {FILTERS[f].label}
                <span className="tabular-nums opacity-70">{all.filter(FILTERS[f].test).length}</span>
              </Button>
            ))}
          </div>
          {!list.length ? (
            <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              No requests match.
            </p>
          ) : (
            // Room at the end: the bug button floats over the corner.
            <ul className="flex flex-col gap-3 pb-20">
              {list.map((r) => (
                <RequestCard
                  key={r.id}
                  request={r}
                  focused={r.id === focusId}
                  openChat={r.id === focusId && focusChat}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <ReportDialog open={asking !== null} onOpenChange={(o) => !o && setAsking(null)} type={asking ?? 'FEATURE'} />
    </div>
  );
}
