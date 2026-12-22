import { NotificationProvider } from '@/context/NotificationContext';
import { ComposerRouteWatcher } from '@/components/Layout/ComposerRouteWatcher';
import { SoftphoneProvider } from '@/context/SoftphoneContext';
import { RecordProvider } from '@/components/Requests/RecordProvider';
import { ReportButton } from '@/components/Requests/ReportButton';
import { AppShell } from './AppShell';

export function AppLayout() {
  // The notification provider lives here rather than in App.tsx: it needs the router
  // for notification click-through, it should only run for authenticated routes, and
  // unmounting on logout is what closes its message stream. The shell is a child so
  // it (and the bell) can consume the context.
  return (
    <NotificationProvider>
      {/* Same reason as the provider above: it needs the router, so it can't live
          beside ComposerProvider in App.tsx. */}
      <ComposerRouteWatcher />
      {/* Registers the browser as a phone on mount — no button, nothing to type.
          Here rather than in App.tsx for the same three reasons as the notification
          provider: it needs the router (the call popup links to the company), it must
          only run for authenticated routes, and unmounting on logout is what
          deregisters it. Being a pathless layout route is also what keeps a live call
          alive while the user navigates between companies — only the <Outlet /> below
          is swapped. */}
      <SoftphoneProvider>
        {/* 2026-12-13: the bug button's screen recording, on every page. */}
        <RecordProvider>
          <AppShell />
          <ReportButton />
        </RecordProvider>
      </SoftphoneProvider>
    </NotificationProvider>
  );
}
