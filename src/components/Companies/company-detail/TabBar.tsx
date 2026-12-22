import type { Tab } from './company-detail-utils';

interface TabBarProps {
  active: Tab;
  onChange: (t: Tab) => void;
  openCount: number;
  resolvedCount: number;
  isInternal?: boolean;
}

export function TabBar({
  active,
  onChange,
  openCount,
  resolvedCount,
  isInternal = false,
}: TabBarProps) {
  // The internal "Cyg Finance" workspace has no client-company data — no details,
  // todos, schedules or external mailbox. Just its own Communications inbox (staff
  // messages and staff-to-staff calls, merged) and the user's own links.
  //
  // It shares the 'communications' key with a client company deliberately: the label is
  // the same, so switching from a company to the workspace should land on the same tab
  // rather than reset.
  const tabs: { key: Tab; label: string }[] = isInternal
    ? [
        { key: 'communications' as Tab, label: 'Communications' },
        { key: 'links', label: 'Links' },
      ]
    : [
    { key: 'details', label: 'Details' },
    { key: 'tasks',   label: `Tasks (${openCount})` },
    { key: 'resolved', label: `Resolved (${resolvedCount})` },
    { key: 'links', label: 'Links' },
    { key: 'schedules' as Tab, label: 'Schedules' },
    { key: 'rules' as Tab, label: 'Rules' },
    { key: 'bank' as Tab, label: 'Bank transactions' },
    { key: 'communications' as Tab, label: 'Communications' },
    { key: 'agents' as Tab, label: 'Agents' },
  ];

  return (
    // Eight tabs at `px-5` need ~800px, which no phone has. The STRIP scrolls sideways —
    // never the page — and `[scrollbar-width:none]` keeps a desktop scrollbar from
    // appearing under a row that fits perfectly well there.
    <div className="flex overflow-x-auto overscroll-x-contain border-b [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={`shrink-0 whitespace-nowrap px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors sm:px-5 sm:py-2.5 ${
            active === key
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
