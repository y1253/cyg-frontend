import { Archive, ClipboardList, Globe, LayoutDashboard, Lightbulb, Settings, User, Users2 } from 'lucide-react';

/**
 * The navigation, declared ONCE.
 *
 * Three surfaces render it — the phone drawer, the tablet rail and the desktop sidebar —
 * and they must not drift: a link added to one and forgotten in the others is invisible
 * on exactly the devices nobody tests on. `short` is the rail's label, which sits under a
 * 18px icon and has ~56px to work with.
 */
export interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  short: string;
  /** 'admin' = ADMIN or MANAGER; 'super' = ADMIN only. Mirrors router.tsx's guards. */
  tier?: 'admin' | 'super';
  /** 2026-12-13: a side tab of the entry above it — indented under it in the sidebar and drawer. */
  sub?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/dashboard',
    icon: <LayoutDashboard size={16} />,
    label: 'Dashboard',
    short: 'Dash',
  },
  // 2026-12-13: every role — their own bugs and suggestions (the bug button), under Dashboard.
  {
    to: '/building-together',
    icon: <Lightbulb size={14} />,
    label: 'Building together',
    short: 'Ideas',
    sub: true,
  },
  {
    to: '/admin/tasks',
    icon: <ClipboardList size={16} />,
    label: 'Tasks',
    short: 'Tasks',
    tier: 'super',
  },
  {
    to: '/admin/users',
    icon: <Users2 size={16} />,
    label: 'Users',
    short: 'Users',
    tier: 'admin',
  },
  {
    to: '/admin/company-settings',
    icon: <Settings size={16} />,
    label: 'Company Settings',
    short: 'Settings',
    tier: 'super',
  },
  {
    to: '/admin/archived',
    icon: <Archive size={16} />,
    label: 'Archived',
    short: 'Archive',
    tier: 'admin',
  },
  // No `tier`, deliberately: this is the one entry every role sees. It is also the only
  // route here whose page is scoped by the JWT rather than by a guard, so there is
  // nothing for a tier to protect.
  {
    to: '/profile',
    icon: <User size={16} />,
    label: 'My Profile',
    short: 'Me',
  },
];

/**
 * The public site's admin, ADMIN only. Deliberately NOT in `NAV_ITEMS`: it manages a
 * different product (cygfinance.com) for different people (its customers), so it sits in
 * its own section pinned to the bottom of the sidebar, in the indigo its pages use
 * (`CustomerSiteShell`) — never mistaken for one more staff page.
 */
export const CUSTOMER_SITE_ITEM: NavItem = {
  to: '/admin/customers',
  icon: <Globe size={16} />,
  label: 'Customer site',
  short: 'Site',
  tier: 'super',
};
