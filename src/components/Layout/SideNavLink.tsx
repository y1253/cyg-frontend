import { NavLink } from 'react-router-dom';
import type { NavItem } from './nav-items';

interface SideNavLinkProps {
  item: NavItem;
  variant: 'drawer' | 'rail' | 'sidebar';
  onNavigate?: () => void;
  /** The Customer site entry: indigo instead of the staff app's colours. */
  site?: boolean;
}

/**
 * One nav row.
 *
 * ⚠️ `h-11` (44px) on the drawer variant, not the desktop `py-2` (~36px). Below `md` every
 * target is thumb-sized; the desktop rows keep their density because a mouse does not need
 * the slack and the sidebar would otherwise gain 40px of height for nothing.
 */
export function SideNavLink({
  item,
  variant,
  onNavigate,
  site = false,
}: SideNavLinkProps) {
  const base =
    variant === 'rail'
      ? 'flex h-14 flex-col items-center justify-center gap-0.5 rounded-md text-[9px] font-medium transition-colors'
      : variant === 'drawer'
        ? `flex h-11 items-center gap-3 rounded-md text-sm font-medium transition-colors ${item.sub ? 'ml-4 border-l pl-3' : 'px-3'}`
        : item.sub
          ? 'ml-4 flex items-center gap-2 rounded-md border-l px-3 py-1.5 text-[13px] font-medium transition-colors'
          : 'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors';

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      title={variant === 'rail' ? item.label : undefined}
      className={({ isActive }) =>
        `${base} ${
          site
            ? isActive
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-indigo-700 hover:bg-indigo-50 hover:text-indigo-900'
            : isActive
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`
      }
    >
      {item.icon}
      {variant === 'rail' ? item.short : item.label}
    </NavLink>
  );
}
