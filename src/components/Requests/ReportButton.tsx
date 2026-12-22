import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bug, ChevronRight, Lightbulb, ListChecks } from 'lucide-react';
import type { FeatureType } from '@/api/featureRequests';
import { INCOMPLETE } from '@/api/staffRequests';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useStaffRequests } from '@/hooks/feature-requests/useStaffRequests';
import { cn } from '@/lib/utils';
import { ReportDialog } from './ReportDialog';

/**
 * 2026-12-13: the staff bug button, on every page of the internal app — the customer site's
 * bug button. Its badge is this person's requests not complete yet (Submitted / Viewed /
 * Planned); it opens "Report a bug", "Suggest a feature" (typed, or a screen recording) and
 * their list on Building together.
 *
 * Bottom-LEFT of the content, beside the sidebar: the bottom-right corner belongs to the
 * docked email composers and the call card.
 */
export function ReportButton() {
  const navigate = useNavigate();
  const requests = useStaffRequests();
  const open = (requests.data ?? []).filter((r) => INCOMPLETE.includes(r.status)).length;
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState<FeatureType | null>(null);

  const pick = (type: FeatureType) => {
    setMenu(false);
    setReport(type);
  };

  return (
    <>
      <Popover open={menu} onOpenChange={setMenu}>
        <PopoverTrigger
          aria-label="Report a bug or suggest a feature"
          title="Report a bug or suggest a feature"
          className={cn(
            'fixed bottom-4 left-4 z-30 flex size-11 items-center justify-center rounded-full bg-white text-foreground shadow-lg ring-1 ring-black/10 transition-transform hover:scale-105 focus-visible:outline-none md:bottom-12 md:left-[88px] lg:left-[224px]',
            menu && 'scale-105',
          )}
        >
          <Bug className="size-5" />
          {open > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] leading-5 font-semibold text-white tabular-nums ring-2 ring-white">
              {open > 99 ? '99+' : open}
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent side="top" align="start" sideOffset={10} className="w-72 gap-0 overflow-hidden rounded-xl p-0">
          <div className="rounded-t-xl bg-gradient-to-br from-slate-900 to-teal-900 px-4 py-3 text-white">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Bug className="size-4 text-teal-300" /> Report a bug or suggest a feature
            </p>
          </div>
          <div className="flex flex-col p-1.5">
            <MenuRow icon={<Bug className="size-4 text-red-600" />} label="Report a bug" onClick={() => pick('BUG')} />
            <MenuRow
              icon={<Lightbulb className="size-4 text-amber-500" />}
              label="Suggest a feature"
              onClick={() => pick('FEATURE')}
            />
            <div className="my-1 h-px bg-border" />
            <MenuRow
              icon={<ListChecks className="size-4 text-primary" />}
              label={open ? `My requests · ${open} not complete` : 'My requests'}
              onClick={() => {
                setMenu(false);
                navigate('/building-together');
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
      <ReportDialog open={report !== null} onOpenChange={(o) => !o && setReport(null)} type={report ?? 'BUG'} />
    </>
  );
}

function MenuRow({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-foreground hover:bg-muted"
    >
      {icon}
      <span className="flex-1">{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </button>
  );
}
