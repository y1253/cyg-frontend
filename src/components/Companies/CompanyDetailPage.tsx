import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { SearchInput } from '@/components/ui/SearchInput';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { assigneeNames, type TodoItem } from '@/api/companies';
import { fetchAuthUrl, type EmailProvider } from '@/api/gmail';
import type { AppTaskSchedule } from '@/api/taskSchedules';
import { ArchiveBanner } from '@/components/Companies/company-detail/ArchiveBanner';
import { BillsCard } from '@/components/Companies/company-detail/BillsCard';
import { CompanyNotesSection } from '@/components/Companies/company-detail/CompanyNotesSection';
import { CompanyStats } from '@/components/Companies/company-detail/CompanyStats';
import { ConfirmDialog } from '@/components/Companies/company-detail/ConfirmDialog';
import { DeleteCompanyDialog } from '@/components/Companies/company-detail/DeleteCompanyDialog';
import { DisconnectMailboxDialog } from '@/components/Companies/company-detail/DisconnectMailboxDialog';
import { EditableCardHeader } from '@/components/Companies/company-detail/EditableCardHeader';
import { Field } from '@/components/Companies/company-detail/Field';
import { FiscalYearPicker } from '@/components/Companies/company-detail/FiscalYearPicker';
import { LinksSection } from '@/components/Companies/company-detail/LinksSection';
import { SchedulesSection } from '@/components/Companies/company-detail/SchedulesSection';
import { SnoozedTodos } from '@/components/Companies/company-detail/SnoozedTodos';
import { TabBar } from '@/components/Companies/company-detail/TabBar';
import { TodoRow } from '@/components/Companies/company-detail/TodoRow';
import { GLOBAL_UI_KEY, getGlobalUI, getTodoUrgency, formatDate, COUNTRY_LABELS, TASK_SORT_LABELS, BUSINESS_TYPES, COMPANY_TYPES, formatFiscalYear, type Tab } from '@/components/Companies/company-detail/company-detail-utils';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { useCompany } from '@/hooks/companies/useCompany';
import { useQuickBooksStatus } from '@/hooks/quickbooks/useQuickBooksStatus';
import { useDeleteCompany } from '@/hooks/companies/useDeleteCompany';
import { usePermanentDeleteCompany } from '@/hooks/companies/usePermanentDeleteCompany';
import { useRestoreCompany } from '@/hooks/companies/useRestoreCompany';
import { useUpdateCompany } from '@/hooks/companies/useUpdateCompany';
import { useDisconnectGmail } from '@/hooks/gmail/useDisconnectGmail';
import { useGmailAccount } from '@/hooks/gmail/useGmailAccount';
import { useGmailUncompletedCount } from '@/hooks/gmail/useGmailUncompletedCount';
import { usePhoneNumber } from '@/hooks/phone/usePhoneNumber';
import { useDeleteSchedule } from '@/hooks/tasks/useDeleteSchedule';
import { useDeleteTodo } from '@/hooks/tasks/useDeleteTodo';
import { useRemoveTodoCycle } from '@/hooks/tasks/useRemoveTodoCycle';
import { useResolveAllOfTask } from '@/hooks/tasks/useResolveAllOfTask';
import { useResolveTodo } from '@/hooks/tasks/useResolveTodo';
import { useSetTodoCycle } from '@/hooks/tasks/useSetTodoCycle';
import { useSnoozeTodo } from '@/hooks/tasks/useSnoozeTodo';
import { useTaskSchedules } from '@/hooks/tasks/useTaskSchedules';
import { useUnsnoozeTodo } from '@/hooks/tasks/useUnsnoozeTodo';
import { useUsers } from '@/hooks/users/useUsers';
import { canManage, isSuperAdmin } from '@/lib/roles';
import { selectItems } from '@/lib/select-items';
import { AddTaskDialog } from './AddTaskDialog';
import { AgentsTab } from './AgentsTab';
import { AssignedUsersCard } from './AssignedUsersCard';
import { BankFeedsCard } from './BankFeedsCard';
import { BankTransactionsSection } from './BankTransactionsSection';
import { CommunicationsTab } from './CommunicationsTab';
import { CustomerAccountDialog } from './CustomerAccountDialog';
import { CustomerRulesSection } from './CustomerRulesSection';
import { QbBankFeedsCard } from './quickbooks-books/QbBankFeedsCard';
import { QbReceiptButton } from './quickbooks-books/QbReceiptButton';
import { QbRulesTab } from './quickbooks-books/QbRulesTab';
import { QbTransactionsSection } from './quickbooks-books/QbTransactionsSection';
import { DataSourcesCard } from './DataSourcesCard';
import { InternalCommunicationsTab } from './InternalCommunicationsTab';
import { PhoneNumberSection } from './PhoneNumberSection';
import { PhoneSettingsSection } from './PhoneSettingsSection';
import { QuickBooksCard } from './QuickBooksCard';
import { SignatureSettingsSection } from './SignatureSettingsSection';
import { WhatsAppSection } from './WhatsAppSection';
import { DomainMailboxDialog } from './communications/DomainMailboxDialog';

// ─── Main page ────────────────────────────────────────────────────────────────

export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();
  // Admin-tier: ADMIN or MANAGER. The prop is still called `isAdmin` all the way
  // down (CommunicationsTab, SchedulesSection, CompanyNotesSection) -- only the
  // source of truth moved. A manager is an admin everywhere inside a company.
  const isAdmin = canManage(user);
  const companyId = Number(id);
  // step9 (2026-12-24): its own QuickBooks books instead of the customer's.
  const qbBooks = !!useQuickBooksStatus(companyId).data?.transferOn;
  // step8 (#22): the "Customer account" picker — ADMIN only (the user's rule).
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const uiKey = `cmp-ui-${companyId}`;
  const getStoredUI = () => {
    try { return JSON.parse(localStorage.getItem(uiKey) ?? '{}'); } catch { return {}; }
  };

  type TaskSort = 'priority' | 'az' | 'za' | 'overdue' | 'number_asc' | 'number_desc';
  const [tab, setTab] = useState<Tab>(() => getStoredUI().tab ?? 'tasks');
  // Communications is mounted lazily on first visit and then KEPT mounted (hidden)
  // rather than unmounted on tab switch, so an open email/chat thread, the folder,
  // the search box and any in-progress reply draft (incl. picked attachments, which
  // can't be persisted) are still there when the user comes back. Companies whose
  // Communications tab is never opened mount nothing and make no Gmail calls.
  const [commVisited, setCommVisited] = useState(() => (getStoredUI().tab ?? 'tasks') === 'communications');
  // The Agents tab is kept the same way (step11 part 2): an agent's live browser stream,
  // its open chat and the steps seen so far survive a visit to another tab.
  const [agentsVisited, setAgentsVisited] = useState(() => (getStoredUI().tab ?? 'tasks') === 'agents');

  // Every tab body renders into the one scroll container below, so its scrollTop is
  // clobbered by whichever tab is showing. Park each tab's offset on the way out and
  // put it back on the way in, so leaving a tab and returning lands where you left.
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollByTab = useRef<Partial<Record<Tab, number>>>({});

  // The only path that changes the tab from the UI — so it's also where the
  // Communications tab gets latched as visited (the other two paths, the initial
  // state above and the [companyId] effect below, set it from the stored tab).
  const handleTabChange = useCallback((next: Tab) => {
    if (contentRef.current) scrollByTab.current[tab] = contentRef.current.scrollTop;
    if (next === 'communications') setCommVisited(true);
    if (next === 'agents') setAgentsVisited(true);
    setTab(next);
  }, [tab]);

  // Runs before CommunicationsTab's own anchor scroll, so a restored chat thread
  // still wins and re-anchors on its opened message (the position we actually want).
  useLayoutEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = scrollByTab.current[tab] ?? 0;
  }, [tab]);
  const [headerCollapsed, setHeaderCollapsed] = useState<boolean>(() => getGlobalUI().headerCollapsed ?? false);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [expandSignal, setExpandSignal] = useState<{ expanded: boolean; seq: number }>(() => ({ expanded: getGlobalUI().expandedAll ?? true, seq: 0 }));
  const [snoozedExpanded, setSnoozedExpanded] = useState<boolean>(() => getGlobalUI().snoozedExpanded ?? false);
  const [taskSort, setTaskSort] = useState<TaskSort>(() => getGlobalUI().taskSort ?? 'priority');
  const [todoSearch, setTodoSearch] = useState('');
  const tasksAllExpanded = expandSignal.seq === 0 || expandSignal.expanded;
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { data: company, isLoading, isError } = useCompany(companyId);
  const { data: users = [] } = useUsers();
  const { data: schedules = [] } = useTaskSchedules(companyId);
  const updateCompanyMutation = useUpdateCompany();
  const deleteCompanyMutation = useDeleteCompany();
  const restoreMutation = useRestoreCompany();
  const permDeleteMutation = usePermanentDeleteCompany();
  const [showPermDeleteConfirm, setShowPermDeleteConfirm] = useState(false);
  const resolveMutation = useResolveTodo(companyId);
  const resolveAllOfTaskMutation = useResolveAllOfTask(companyId);
  const deleteMutation = useDeleteTodo(companyId);
  const setCycleMutation = useSetTodoCycle(companyId);
  const removeCycleMutation = useRemoveTodoCycle(companyId);
  const snoozeMutation = useSnoozeTodo(companyId);
  const unsnoozeMutation = useUnsnoozeTodo(companyId);
  const deleteScheduleMutation = useDeleteSchedule(companyId);

  type EditSection = 'info' | 'contact' | 'legal' | 'accountant' | 'billing' | null;
  const [editSection, setEditSection] = useState<EditSection>(null);

  const [infoForm, setInfoForm] = useState({
    businessName: '', country: '', businessType: '', companyType: '',
    companyActivity: '', qbPlan: '', supportNumber: '',
  });
  const [contactForm, setContactForm] = useState({
    personalName: '', privateEmail: '', privatePhone: '',
  });
  const [legalForm, setLegalForm] = useState({
    neq: '', revenueQcId: '', craBn: '', fiscalYear: '',
  });
  const [accountantForm, setAccountantForm] = useState({
    accountantName: '', accountantEmail: '', accountantPhone: '',
  });
  const [billingForm, setBillingForm] = useState({ billingEmail: '', billingPassword: '' });
  const [showBillingPw, setShowBillingPw] = useState(false);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [disconnectGmailConfirmOpen, setDisconnectGmailConfirmOpen] = useState(false);
  // step8 (2026-12-15): the CYG address dialog (abc@email.cygfinance.com).
  const [domainMailOpen, setDomainMailOpen] = useState(false);

  const { data: gmailAccount } = useGmailAccount(companyId);
  // Drives the read-only state of the manual Support Number field below.
  const { data: managedNumber } = usePhoneNumber(companyId);
  const { data: uncompletedData } = useGmailUncompletedCount(companyId, gmailAccount);
  const disconnectGmailMutation = useDisconnectGmail(companyId);

  const handleConnectGmail = useCallback(
    async (provider: EmailProvider = 'GOOGLE') => {
      if (!token) return;
      setConnectingGmail(true);
      try {
        const { authUrl } = await fetchAuthUrl(token, companyId, provider);
        // NOT `noopener`: with it window.open returns null and the popup has no opener, so
        // neither the message nor the closed-poll below could ever finish the connect.
        const popup = window.open(authUrl, `${provider}-oauth`, 'width=500,height=600');
        const onMessage = (e: MessageEvent<{ type: string }>) => {
          if (e.origin !== window.location.origin) return;
          const t = e.data?.type;
          if (
            t === 'gmail-connected' ||
            t === 'gmail-error' ||
            t === 'microsoft-connected' ||
            t === 'microsoft-error'
          ) {
            void qc.invalidateQueries({ queryKey: ['gmail-account', companyId] });
            setConnectingGmail(false);
            window.removeEventListener('message', onMessage);
          }
        };
        window.addEventListener('message', onMessage);
        const poll = setInterval(() => {
          if (popup?.closed) {
            clearInterval(poll);
            setConnectingGmail(false);
            window.removeEventListener('message', onMessage);
          }
        }, 500);
      } catch {
        setConnectingGmail(false);
      }
    },
    [token, companyId, qc],
  );

  // Persist per-company tab to localStorage
  useEffect(() => {
    try { localStorage.setItem(uiKey, JSON.stringify({ tab })); } catch { /* storage full / private mode */ }
  }, [tab, uiKey]);

  // Persist global UI prefs (shared across all companies) to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(GLOBAL_UI_KEY, JSON.stringify({ taskSort, headerCollapsed, snoozedExpanded, expandedAll: expandSignal.expanded }));
    } catch { /* storage full / private mode */ }
  }, [taskSort, headerCollapsed, snoozedExpanded, expandSignal.expanded]);

  // Reload prefs when navigating between companies (component reuses the same instance)
  useEffect(() => {
    const s = getStoredUI();
    const g = getGlobalUI();
    // Re-reading the stored prefs on a company switch is this effect's whole job.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTab(s.tab ?? 'tasks');
    setCommVisited((s.tab ?? 'tasks') === 'communications');
    setAgentsVisited((s.tab ?? 'tasks') === 'agents');
    scrollByTab.current = {};
    setTaskSort(g.taskSort ?? 'priority');
    setHeaderCollapsed(g.headerCollapsed ?? false);
    setSnoozedExpanded(g.snoozedExpanded ?? false);
    setExpandSignal({ expanded: g.expandedAll ?? true, seq: 0 });
  }, [companyId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Opening one message from the notification bell ──────────────────────────
  // Only the TAB is this component's business; the selection itself is applied by the
  // keyed Communications tab, which is why this deliberately does not clear
  // `pendingOpen`.
  //
  // It has to be a live effect rather than the stored-tab read above: this component
  // reuses one instance across /companies/:id, so clicking a notification for the company
  // already on screen fires no [companyId] effect and nothing would switch tabs.
  const { pendingOpen } = useNotifications();
  useEffect(() => {
    if (!pendingOpen || pendingOpen.companyId !== companyId) return;
    // Both, in one commit: the tab is lazily mounted behind `commVisited`, so setting the
    // tab alone would leave nothing there to receive the selection.
    //
    // set-state-in-effect is disabled rather than worked around: `pendingOpen` is an
    // external request channel (the notification panel, mounted above the router), which
    // is the subscribe case the rule exempts in prose but cannot detect. Deriving the tab
    // during render instead would snap back to the previous tab the moment the
    // Communications tab consumed and cleared the request. The `[companyId]` effect above
    // has the same shape for the same reason.
    // step11: an agent's popup lands on the Agents tab (AgentsTab opens the chat).
    if (pendingOpen.scope === 'agent') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAgentsVisited(true);
      setTab('agents');
      return;
    }
    setCommVisited(true);
    setTab('communications');
  }, [pendingOpen, companyId]);

  function startEdit(section: EditSection) {
    if (!company) return;
    if (section === 'info') {
      setInfoForm({
        businessName:    company.businessName ?? '',
        country:         company.country ?? '',
        businessType:    company.businessType ?? '',
        companyType:     company.companyType ?? '',
        companyActivity: company.companyActivity ?? '',
        qbPlan:          company.qbPlan ?? '',
        supportNumber:   company.supportNumber ?? '',
      });
    } else if (section === 'contact') {
      setContactForm({
        personalName: company.contactInfo?.personalName ?? '',
        privateEmail: company.contactInfo?.privateEmail ?? '',
        privatePhone: company.contactInfo?.privatePhone ?? '',
      });
    } else if (section === 'legal') {
      const fy = company.legalInfo?.fiscalYear;
      const fyVal = fy ? fy.substring(0, 10) : ''; // keep "2000-MM-DD"
      setLegalForm({
        neq:         company.legalInfo?.neq         ?? '',
        revenueQcId: company.legalInfo?.revenueQcId ?? '',
        craBn:       company.legalInfo?.craBn       ?? '',
        fiscalYear:  fyVal,
      });
    } else if (section === 'accountant') {
      setAccountantForm({
        accountantName:  company.accountant?.name  ?? '',
        accountantEmail: company.accountant?.email ?? '',
        accountantPhone: company.accountant?.phone ?? '',
      });
    } else if (section === 'billing') {
      setBillingForm({
        billingEmail:    company.billing?.billingEmail    ?? '',
        billingPassword: '',
      });
    }
    setEditSection(section);
  }

  function cancelEdit() { setEditSection(null); }

  function saveSection(section: EditSection) {
    if (!section) return;
    const data = section === 'info'       ? infoForm
               : section === 'contact'    ? contactForm
               : section === 'legal'      ? legalForm
               : section === 'accountant' ? accountantForm
               : billingForm;
    updateCompanyMutation.mutate(
      { id: companyId, data },
      { onSuccess: () => setEditSection(null) },
    );
  }

  if (isLoading) return <div className="p-8 text-muted-foreground text-sm">Loading…</div>;
  if (isError || !company) return <div className="p-8 text-destructive text-sm">Company not found.</div>;

  const now = new Date();
  function isSnoozedNow(todo: TodoItem): boolean {
    return !!todo.snoozedUntil && new Date(todo.snoozedUntil) > now;
  }

  const resolvedTodos = company.todos.filter(t => t.resolved);
  // openTodos sorted after scheduleMap is built — see below

  // Build a map: scheduleId → schedule — active only so disabled schedules don't surface notes
  const scheduleMap = new Map<number, AppTaskSchedule>(
    schedules.filter((s: AppTaskSchedule) => !s.deletedAt)
      .map((s: AppTaskSchedule) => [s.id, s])
  );

  function getSchedule(todo: TodoItem): AppTaskSchedule | null {
    if (!todo.scheduleId) return null;
    return scheduleMap.get(todo.scheduleId) ?? null;
  }

  function getOverdueDays(todo: TodoItem): number {
    if (!todo.dueDate) return 0;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(todo.dueDate.slice(0, 10) + 'T00:00:00');
    return (today.getTime() - due.getTime()) / 86_400_000;
  }

  function getTodoPriority(todo: TodoItem): number {
    const isImportant = getSchedule(todo)?.isImportant ?? false;
    const isUrgent = getTodoUrgency(todo.dueDate) === 'urgent';
    if (isImportant && isUrgent) return 0;
    if (isUrgent) return 1;
    if (isImportant) return 2;
    return 3;
  }

  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const openTodos = company.todos
    .filter(t => {
      if (t.resolved || isSnoozedNow(t)) return false;
      if (!t.dueDate) return true;
      return new Date(t.dueDate.slice(0, 10) + 'T00:00:00') <= startOfToday;
    })
    .sort((a, b) => {
      const pa = getTodoPriority(a), pb = getTodoPriority(b);
      if (pa !== pb) return pa - pb;
      return getOverdueDays(b) - getOverdueDays(a);
    });

  const snoozedTodos = company.todos.filter(t => !t.resolved && isSnoozedNow(t));

  const todoSearchQuery = todoSearch.trim().toLowerCase();
  const visibleTodos = todoSearchQuery
    ? openTodos.filter(t => t.task.title.toLowerCase().includes(todoSearchQuery))
    : openTodos;

  const sortedTodos = taskSort === 'az'          ? [...visibleTodos].sort((a, b) => a.task.title.localeCompare(b.task.title))
                   : taskSort === 'za'          ? [...visibleTodos].sort((a, b) => b.task.title.localeCompare(a.task.title))
                   : taskSort === 'overdue'     ? [...visibleTodos].sort((a, b) => getOverdueDays(b) - getOverdueDays(a))
                   : taskSort === 'number_asc'  ? [...visibleTodos].sort((a, b) => {
                       const an = a.task.orderNumber ?? Infinity;
                       const bn = b.task.orderNumber ?? Infinity;
                       return an !== bn ? an - bn : a.task.title.localeCompare(b.task.title);
                     })
                   : taskSort === 'number_desc' ? [...visibleTodos].sort((a, b) => {
                       const an = a.task.orderNumber ?? -Infinity;
                       const bn = b.task.orderNumber ?? -Infinity;
                       return an !== bn ? bn - an : a.task.title.localeCompare(b.task.title);
                     })
                   : visibleTodos;

  const urgentTodos        = taskSort === 'priority' ? visibleTodos.filter(t => getTodoPriority(t) <= 1) : [];
  const importantOnlyTodos = taskSort === 'priority' ? visibleTodos.filter(t => getTodoPriority(t) === 2) : [];
  const restTodos          = taskSort === 'priority' ? visibleTodos.filter(t => getTodoPriority(t) === 3) : [];
  const importantCount     = openTodos.filter(t => getSchedule(t)?.isImportant ?? false).length;
  const stats = {
    openCount: openTodos.length,
    importantCount,
    urgentCount: openTodos.filter(t => getTodoUrgency(t.dueDate) === 'urgent').length,
    uncompletedCount: gmailAccount ? (uncompletedData?.count ?? 0) : null,
  };

  function todoRowProps(todo: TodoItem) {
    const sched = getSchedule(todo);
    return {
      todo,
      schedule: sched,
      adminNote: sched?.note ?? null,
      userNote: sched?.userNote ?? null,
      isAdmin,
      isImportant: sched?.isImportant ?? false,
      onToggle: () => resolveMutation.mutate(todo.id),
      togglePending: resolveMutation.isPending || resolveAllOfTaskMutation.isPending,
      sameTaskOpenCount: (company?.todos ?? []).filter(
        t => !t.resolved && t.id !== todo.id && t.task.id === todo.task.id,
      ).length,
      onResolveAllOfTask: () => resolveAllOfTaskMutation.mutate(todo.id),
      onDelete: () => deleteMutation.mutate(todo.id),
      onSetCycle: (cycle: number) => setCycleMutation.mutate({ id: todo.id, cycle }),
      onRemoveCycle: () => removeCycleMutation.mutate(todo.id),
      onSnooze: (days: number) => snoozeMutation.mutate({ id: todo.id, days }),
      expandSignal,
    };
  }

  const isArchived = !!company.deletedAt;
  const isInternal = !!company.isInternal;
  // The workspace only has two tabs, but `tab` is restored from localStorage and
  // may hold a client-company tab ('tasks', 'details', …) — or one of the two the
  // workspace used to have, 'messages' and 'calls', which are now one merged tab.
  // Coerce instead of syncing state, so there is no flash of an invalid tab on first
  // render and a stale stored value cannot render a blank workspace.
  const internalTab: Tab = tab === 'links' ? 'links' : 'communications';

  // ── Internal "Cyg Finance" workspace ──────────────────────────────────────
  // A per-user container for internal messaging + that user's private links, not
  // a client company: no stats, notes, todos, schedules or external mailbox. It
  // returns early rather than threading `isInternal` through the whole page body.
  if (isInternal) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 pt-4 pb-0 sm:px-6 sm:pt-6">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-teal-800">{company.businessName}</h1>
            <Badge className="bg-teal-100 text-teal-800 hover:bg-teal-100">Internal</Badge>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Your private workspace — message and call colleagues, and keep your own links.
          </p>
          <TabBar
            active={internalTab}
            onChange={handleTabChange}
            openCount={0}
            resolvedCount={0}
            isInternal
          />
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {/* Communications stays mounted while Links is showing so an open thread, an
              open call and a half-typed reply survive the tab switch (same contract as
              a client company's Communications tab). */}
          <div className={internalTab === 'communications' ? 'contents' : 'hidden'}>
            <InternalCommunicationsTab
              active={internalTab === 'communications'}
            />
          </div>
          {internalTab === 'links' && <LinksSection companyId={companyId} />}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Archive banner */}
      {isArchived && (
        <ArchiveBanner
          deletedAt={company.deletedAt!}
          isAdmin={isAdmin}
          restorePending={restoreMutation.isPending}
          onRestore={() => restoreMutation.mutate(companyId, { onSuccess: () => navigate('/admin/archived') })}
          onDeletePermanently={() => setShowPermDeleteConfirm(true)}
        />
      )}

      {/* Page header */}
      <div className={headerCollapsed ? 'px-4 pt-3 pb-0 sm:px-6' : 'px-4 pt-4 pb-0 sm:px-6 sm:pt-6'}>
        <div className={`flex items-center gap-3 ${headerCollapsed ? 'mb-0.5' : 'mb-1'}`}>
          <button
            type="button"
            onClick={() => setHeaderCollapsed(c => !c)}
            className="text-muted-foreground hover:text-foreground shrink-0"
            title={headerCollapsed ? 'Expand header' : 'Collapse header'}
          >
            {headerCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
          {/* `min-w-0` + `truncate`: a long business name would otherwise widen the flex
              row past the viewport and take the whole page into a sideways scroll. */}
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold sm:text-2xl">
            {company.businessName}
          </h1>
          <Badge
            variant={company.status ? 'default' : 'secondary'}
            className="shrink-0"
          >
            {company.status ? 'Active' : 'Inactive'}
          </Badge>
          {isAdmin && !isArchived && (
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 size={14} />
              {/* The icon alone carries it on a phone; the label is what makes the
                  button too wide to sit beside a name and a status badge. */}
              <span className="hidden sm:inline">Delete Company</span>
            </Button>
          )}
        </div>
        {!headerCollapsed && (
          <>
            <p className="mb-4 text-xs text-muted-foreground sm:text-sm">
              {company.country ?? '—'} · Registered {formatDate(company.createdAt)} ·{' '}
              {company.assignedUsers.length > 0
                ? <>Assigned to <span className="font-medium text-foreground">{assigneeNames(company.assignedUsers, 3)}</span></>
                : <span className="text-orange-600 font-medium">Unassigned</span>
              }
              {isAdmin && (
                <>
                  {' · '}
                  {company.supportNumber
                    ? <span className="font-medium text-foreground">{company.supportNumber}</span>
                    : <span className="text-orange-600 font-medium">No support number</span>
                  }
                </>
              )}
            </p>

            {/* Stats */}
            <CompanyStats {...stats} />

          </>
        )}

        {headerCollapsed && (
          <CompanyStats {...stats} compact />
        )}

        <CompanyNotesSection companyId={companyId} isAdmin={isAdmin} compact={headerCollapsed} />

        <TabBar
          active={tab}
          onChange={handleTabChange}
          openCount={openTodos.length}
          resolvedCount={resolvedTodos.length}
        />
      </div>

      {/* Tab content */}
      <div ref={contentRef} className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">

        {/* ── Details tab ── */}
        {tab === 'details' && (
          <div className="flex flex-col gap-4 max-w-3xl">

            {/* Company Info */}
            <Card>
              {isAdmin ? (
                <EditableCardHeader
                  title="Company Info"
                  editing={editSection === 'info'}
                  saving={updateCompanyMutation.isPending}
                  onEdit={() => startEdit('info')}
                  onSave={() => saveSection('info')}
                  onCancel={cancelEdit}
                  error={editSection === 'info' && updateCompanyMutation.isError
                    ? (updateCompanyMutation.error instanceof Error ? updateCompanyMutation.error.message : 'Error')
                    : null}
                />
              ) : (
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Company Info</CardTitle>
                </CardHeader>
              )}
              <CardContent>
                {editSection === 'info' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Business Name</Label>
                      <Input className="h-8 text-sm" value={infoForm.businessName}
                        onChange={e => setInfoForm(f => ({ ...f, businessName: e.target.value }))} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Country</Label>
                      <Select items={COUNTRY_LABELS} value={infoForm.country || null}
                        onValueChange={v => setInfoForm(f => ({ ...f, country: v ?? '' }))}>
                        <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select…" /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(COUNTRY_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Business Type</Label>
                      <Select items={selectItems(BUSINESS_TYPES, t => t.value, t => t.label)} value={infoForm.businessType || null}
                        onValueChange={v => setInfoForm(f => ({ ...f, businessType: v ?? '' }))}>
                        <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select…" /></SelectTrigger>
                        <SelectContent>
                          {BUSINESS_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Company Type</Label>
                      <Select items={selectItems(COMPANY_TYPES, t => t.value, t => t.label)} value={infoForm.companyType || null}
                        onValueChange={v => setInfoForm(f => ({ ...f, companyType: v ?? '' }))}>
                        <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select…" /></SelectTrigger>
                        <SelectContent>
                          {COMPANY_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">QB Plan</Label>
                      <Input className="h-8 text-sm" value={infoForm.qbPlan}
                        onChange={e => setInfoForm(f => ({ ...f, qbPlan: e.target.value }))} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Support Number</Label>
                      {/* Once SignalWire manages the number, this column is a mirror of the
                            SupportNumber row, not an editable field. The server rejects a change
                            either way; disabling it stops an admin typing into a field that 400s. */}
                      <Input className="h-8 text-sm" value={infoForm.supportNumber}
                        placeholder="+15141234567"
                        disabled={!!managedNumber}
                        onChange={e => setInfoForm(f => ({ ...f, supportNumber: e.target.value }))} />
                      {managedNumber && (
                        <p className="text-[11px] text-muted-foreground">
                          Managed by SignalWire — disconnect the number to edit manually.
                        </p>
                      )}
                    </div>
                    <div className="col-span-2 flex flex-col gap-1">
                      <Label className="text-xs">Business Activity</Label>
                      <textarea
                        value={infoForm.companyActivity}
                        onChange={e => setInfoForm(f => ({ ...f, companyActivity: e.target.value }))}
                        rows={3}
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <Field label="Business Name"  value={company.businessName} />
                    <Field label="Country"        value={company.country} />
                    <Field label="Business Type"  value={BUSINESS_TYPES.find(t => t.value === company.businessType)?.label ?? company.businessType} />
                    <Field label="Company Type"   value={COMPANY_TYPES.find(t => t.value === company.companyType)?.label ?? company.companyType} />
                    <Field label="QB Plan"        value={company.qbPlan} />
                    <Field label="Support #"      value={company.supportNumber} />
                    {company.companyActivity && (
                      <div className="col-span-2 sm:col-span-3">
                        <Field label="Activity" value={company.companyActivity} />
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Contact */}
            <Card>
              {isAdmin ? (
                <EditableCardHeader
                  title="Contact"
                  editing={editSection === 'contact'}
                  saving={updateCompanyMutation.isPending}
                  onEdit={() => startEdit('contact')}
                  onSave={() => saveSection('contact')}
                  onCancel={cancelEdit}
                  error={editSection === 'contact' && updateCompanyMutation.isError
                    ? (updateCompanyMutation.error instanceof Error ? updateCompanyMutation.error.message : 'Error') : null}
                />
              ) : (
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Contact</CardTitle></CardHeader>
              )}
              <CardContent>
                {editSection === 'contact' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { key: 'personalName', label: 'Name' },
                      { key: 'privateEmail', label: 'Email' },
                      { key: 'privatePhone', label: 'Phone' },
                    ].map(({ key, label }) => (
                      <div key={key} className="flex flex-col gap-1">
                        <Label className="text-xs">{label}</Label>
                        <Input className="h-8 text-sm"
                          value={contactForm[key as keyof typeof contactForm]}
                          onChange={e => setContactForm(f => ({ ...f, [key]: e.target.value }))} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <Field label="Name"             value={company.contactInfo?.personalName} />
                    <Field label="Email"            value={company.contactInfo?.privateEmail} />
                    <Field label="Phone"            value={company.contactInfo?.privatePhone} />
                    {/* The cygfinance.com account that registered (or was linked to) it. */}
                    {isSuperAdmin(user) ? (
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Customer account</p>
                        <div className="flex items-start gap-1.5">
                          <p className="text-sm font-medium">
                            {company.customer
                              ? [company.customer.name, company.customer.email].filter(Boolean).join(' · ')
                              : 'None'}
                          </p>
                          <button
                            type="button"
                            onClick={() => setCustomerDialogOpen(true)}
                            title="Change the customer account"
                            className="mt-0.5 text-muted-foreground hover:text-foreground"
                          >
                            <Pencil size={13} />
                          </button>
                        </div>
                        <CustomerAccountDialog
                          open={customerDialogOpen}
                          onOpenChange={setCustomerDialogOpen}
                          companyId={company.id}
                          current={company.customer}
                        />
                      </div>
                    ) : (
                      <Field
                        label="Customer account"
                        value={company.customer ? [company.customer.name, company.customer.email].filter(Boolean).join(' · ') : null}
                      />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Bills — answered by the customer at registration, editable here */}
            <BillsCard
              trackOpenBills={company.trackOpenBills}
              isAdmin={isAdmin}
              saving={updateCompanyMutation.isPending}
              onChange={value => updateCompanyMutation.mutate({ id: companyId, data: { trackOpenBills: value } })}
            />

            {/* Legal (Canada) */}
            {(company.legalInfo || isAdmin) && (
              <Card>
                {isAdmin ? (
                  <EditableCardHeader
                    title="Legal (Canada)"
                    editing={editSection === 'legal'}
                    saving={updateCompanyMutation.isPending}
                    onEdit={() => startEdit('legal')}
                    onSave={() => saveSection('legal')}
                    onCancel={cancelEdit}
                    error={editSection === 'legal' && updateCompanyMutation.isError
                      ? (updateCompanyMutation.error instanceof Error ? updateCompanyMutation.error.message : 'Error') : null}
                  />
                ) : (
                  <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Legal (Canada)</CardTitle></CardHeader>
                )}
                <CardContent>
                  {editSection === 'legal' ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        { key: 'neq',         label: 'NEQ' },
                        { key: 'revenueQcId', label: 'Revenue QC ID' },
                        { key: 'craBn',       label: 'CRA BN' },
                      ].map(({ key, label }) => (
                        <div key={key} className="flex flex-col gap-1">
                          <Label className="text-xs">{label}</Label>
                          <Input className="h-8 text-sm"
                            value={legalForm[key as keyof typeof legalForm]}
                            onChange={e => setLegalForm(f => ({ ...f, [key]: e.target.value }))} />
                        </div>
                      ))}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs">Fiscal Year End</Label>
                        <FiscalYearPicker
                          value={legalForm.fiscalYear}
                          onChange={v => setLegalForm(f => ({ ...f, fiscalYear: v }))}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <Field label="NEQ"           value={company.legalInfo?.neq} />
                      <Field label="Revenue QC ID" value={company.legalInfo?.revenueQcId} />
                      <Field label="CRA BN"        value={company.legalInfo?.craBn} />
                      <Field label="Fiscal Year"   value={formatFiscalYear(company.legalInfo?.fiscalYear)} />
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Accountant */}
            <Card>
              {isAdmin ? (
                <EditableCardHeader
                  title="Accountant"
                  editing={editSection === 'accountant'}
                  saving={updateCompanyMutation.isPending}
                  onEdit={() => startEdit('accountant')}
                  onSave={() => saveSection('accountant')}
                  onCancel={cancelEdit}
                  error={editSection === 'accountant' && updateCompanyMutation.isError
                    ? (updateCompanyMutation.error instanceof Error ? updateCompanyMutation.error.message : 'Error') : null}
                />
              ) : (
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Accountant</CardTitle></CardHeader>
              )}
              <CardContent>
                {editSection === 'accountant' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { key: 'accountantName',  label: 'Name' },
                      { key: 'accountantEmail', label: 'Email' },
                      { key: 'accountantPhone', label: 'Phone' },
                    ].map(({ key, label }) => (
                      <div key={key} className="flex flex-col gap-1">
                        <Label className="text-xs">{label}</Label>
                        <Input className="h-8 text-sm"
                          value={accountantForm[key as keyof typeof accountantForm]}
                          onChange={e => setAccountantForm(f => ({ ...f, [key]: e.target.value }))} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <Field label="Name"  value={company.accountant?.name} />
                    <Field label="Email" value={company.accountant?.email} />
                    <Field label="Phone" value={company.accountant?.phone} />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* step11: where the company's data lives (books, invoices, bank…) */}
            <DataSourcesCard companyId={company.id} canEdit={isAdmin} />

            {/* step2.md: QuickBooks Online through the API — an admin connects it */}
            <QuickBooksCard companyId={company.id} canConnect={isSuperAdmin(user)} />

            {/* step2.md: bank feeds through Plaid — an admin connects the bank login */}
            {qbBooks ? (
              <QbBankFeedsCard companyId={company.id} canConnect={isSuperAdmin(user)} />
            ) : (
              <BankFeedsCard companyId={company.id} canConnect={isSuperAdmin(user)} />
            )}

            {/* Billing (admin only) */}
            {isAdmin && (
              <Card>
                <EditableCardHeader
                  title="Billing"
                  editing={editSection === 'billing'}
                  saving={updateCompanyMutation.isPending}
                  onEdit={() => startEdit('billing')}
                  onSave={() => saveSection('billing')}
                  onCancel={cancelEdit}
                  error={editSection === 'billing' && updateCompanyMutation.isError
                    ? (updateCompanyMutation.error instanceof Error ? updateCompanyMutation.error.message : 'Error') : null}
                />
                <CardContent>
                  {editSection === 'billing' ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs">Billing Email</Label>
                        <Input className="h-8 text-sm" type="email"
                          value={billingForm.billingEmail}
                          onChange={e => setBillingForm(f => ({ ...f, billingEmail: e.target.value }))} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs">New Password <span className="text-muted-foreground">(leave blank to keep)</span></Label>
                        <Input className="h-8 text-sm" type="password"
                          value={billingForm.billingPassword}
                          placeholder="Enter new password…"
                          onChange={e => setBillingForm(f => ({ ...f, billingPassword: e.target.value }))} />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <Field label="Billing Email" value={company.billing?.billingEmail} />
                        {company.billing?.billingPassword && (
                          <div>
                            <p className="text-xs text-muted-foreground mb-0.5">Password</p>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium font-mono">
                                {showBillingPw ? company.billing.billingPassword : '••••••••••'}
                              </p>
                              <button
                                type="button"
                                onClick={() => setShowBillingPw(v => !v)}
                                className="text-muted-foreground hover:text-foreground transition-colors"
                                title={showBillingPw ? 'Hide password' : 'Show password'}
                              >
                                {showBillingPw ? <EyeOff size={14} /> : <Eye size={14} />}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      {/* Email connection (Gmail or Outlook — one at a time) */}
                      {isAdmin && (
                        <div className="flex items-center gap-3 pt-1 border-t">
                          <p className="text-xs text-muted-foreground">
                            {gmailAccount
                              ? gmailAccount.provider === 'MICROSOFT'
                                ? 'Outlook'
                                : gmailAccount.provider === 'DOMAIN'
                                  ? 'CYG mail'
                                  : 'Gmail'
                              : 'Email'}
                          </p>
                          {gmailAccount ? (
                            <div className="flex items-center gap-2 flex-1">
                              <Badge variant="outline" className="text-teal-700 border-teal-200 bg-teal-50 text-xs">
                                {gmailAccount.emailAddress ?? gmailAccount.gmailAddress}
                              </Badge>
                              {gmailAccount.provider === 'DOMAIN' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-6 px-2 text-xs"
                                  onClick={() => setDomainMailOpen(true)}
                                >
                                  Change
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 px-2 text-xs text-destructive border-destructive/30 hover:bg-destructive/5"
                                onClick={() => setDisconnectGmailConfirmOpen(true)}
                              >
                                Disconnect
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 px-2 text-xs text-teal-700 border-teal-200 hover:bg-teal-50"
                                disabled={connectingGmail}
                                onClick={() => void handleConnectGmail('GOOGLE')}
                              >
                                {connectingGmail ? 'Opening…' : 'Connect Gmail'}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 px-2 text-xs"
                                disabled={connectingGmail}
                                onClick={() => void handleConnectGmail('MICROSOFT')}
                              >
                                {connectingGmail ? 'Opening…' : 'Connect Outlook'}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 px-2 text-xs"
                                onClick={() => setDomainMailOpen(true)}
                              >
                                CYG address
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {isAdmin && !isArchived && (
              <PhoneNumberSection
                companyId={companyId}
                companyCountry={company.country}
              />
            )}

            {/* Management tier connects through Meta's popup; attaching the firm's own
                number is ADMIN only, since it hands the company the firm's token. */}
            {isAdmin && !isArchived && (
              <WhatsAppSection
                companyId={companyId}
                companyCountry={company.country}
              />
            )}

            {isAdmin && !isArchived && (
              <PhoneSettingsSection companyId={companyId} />
            )}

            {/* Same gate as the phone card: management tier, and not on an archived
                company, where every other editable card is hidden too. */}
            {isAdmin && !isArchived && (
              <SignatureSettingsSection companyId={companyId} />
            )}

            {/* Assigned users (admin only) */}
            {isAdmin && (
              <AssignedUsersCard
                companyId={companyId}
                assigned={company.assignedUsers}
                users={users}
              />
            )}
          </div>
        )}

        {/* ── Tasks tab ── */}
        {tab === 'tasks' && (
          <div className="flex flex-col gap-4 max-w-3xl">
            {/* Search bar */}
            <SearchInput
              value={todoSearch}
              onChange={setTodoSearch}
              placeholder="Search tasks…"
              className="h-8 text-xs"
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const next = !tasksAllExpanded;
                  setExpandSignal(s => ({ expanded: next, seq: s.seq + 1 }));
                }}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                {tasksAllExpanded
                  ? <><ChevronUp size={13} /> Collapse All</>
                  : <><ChevronDown size={13} /> Expand All</>
                }
              </button>
              <Select items={TASK_SORT_LABELS} value={taskSort} onValueChange={v => setTaskSort(v as TaskSort)}>
                <SelectTrigger className="h-7 w-40 text-[11px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TASK_SORT_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {visibleTodos.length === 0 && snoozedTodos.length === 0 && !todoSearchQuery ? (
              <p className="text-sm text-muted-foreground">All tasks resolved.</p>
            ) : visibleTodos.length === 0 && todoSearchQuery ? (
              <p className="text-sm text-muted-foreground">No tasks match your search.</p>
            ) : visibleTodos.length === 0 ? null : (
              <div className="flex flex-col gap-2">
                {taskSort !== 'priority' ? (
                  sortedTodos.map(todo => (
                    <TodoRow key={todo.id} {...todoRowProps(todo)} />
                  ))
                ) : (
                  <>
                    {urgentTodos.length > 0 && (
                      <>
                        <p className="text-xs font-semibold uppercase tracking-wide text-purple-700 px-1">
                          Overdue 25 days · {urgentTodos.length}
                        </p>
                        {urgentTodos.map(todo => (
                          <TodoRow key={todo.id} {...todoRowProps(todo)} />
                        ))}
                        {(importantOnlyTodos.length > 0 || restTodos.length > 0) && (
                          <div className="border-t border-border my-1" />
                        )}
                      </>
                    )}
                    {importantOnlyTodos.length > 0 && (
                      <>
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 px-1">
                          Important · {importantOnlyTodos.length}
                        </p>
                        {importantOnlyTodos.map(todo => (
                          <TodoRow key={todo.id} {...todoRowProps(todo)} />
                        ))}
                        {restTodos.length > 0 && (
                          <div className="border-t border-border my-1" />
                        )}
                      </>
                    )}
                    {restTodos.map(todo => (
                      <TodoRow key={todo.id} {...todoRowProps(todo)} />
                    ))}
                  </>
                )}
              </div>
            )}

            {/* Snoozed todos */}
            {snoozedTodos.length > 0 && (
              <SnoozedTodos
                todos={snoozedTodos}
                expanded={snoozedExpanded}
                onToggleExpanded={() => setSnoozedExpanded(v => !v)}
                onUnsnooze={todoId => unsnoozeMutation.mutate(todoId)}
              />
            )}

          </div>
        )}

        {/* ── Resolved tab ── */}
        {tab === 'resolved' && (
          <div className="flex flex-col gap-2 max-w-3xl">
            {resolvedTodos.length === 0 ? (
              <p className="text-sm text-muted-foreground">No resolved tasks yet.</p>
            ) : (
              resolvedTodos.map(todo => (
                <TodoRow key={todo.id} {...todoRowProps(todo)} />
              ))
            )}
          </div>
        )}

        {/* ── Links tab ── */}
        {tab === 'links' && (
          <LinksSection companyId={companyId} />
        )}

        {/* ── Rules tab — the customer's own bookkeeping rules (step2) ── */}
        {tab === 'rules' && (
          qbBooks ? (
            /* pb-16: the floating buttons never cover the last row. */
            <div className="pb-16">
              <QbRulesTab companyId={companyId} canEdit={isAdmin} />
            </div>
          ) : (
            <CustomerRulesSection companyId={companyId} canEdit={isAdmin} />
          )
        )}

        {/* ── Bank transactions tab — the customer API's categorised bank rows (step11) ── */}
        {tab === 'bank' && (
          qbBooks ? (
            /* pb-16: the floating buttons never cover the last row. */
            <div className="pb-16">
              <QbTransactionsSection companyId={companyId} canEdit={isAdmin} />
            </div>
          ) : (
            <BankTransactionsSection companyId={companyId} canEdit={isAdmin} />
          )
        )}

        {/* ── Agents tab (step12; kept mounted once visited, like Communications below —
            the live browser stream keeps running while another tab is open) ── */}
        {agentsVisited && (
          <div className={tab === 'agents' ? 'contents' : 'hidden'}>
            <AgentsTab key={companyId} companyId={companyId} canEdit={isAdmin} />
          </div>
        )}

        {/* ── Schedules tab ── */}
        {tab === 'schedules' && (
          <div className="flex flex-col gap-4 max-w-3xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Recurring Schedules</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isAdmin ? 'Manage repeating tasks assigned to this company.' : 'Repeating tasks for this company.'}
                </p>
              </div>
              {isAdmin && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => setAddTaskOpen(true)}
                >
                  <Plus size={14} /> Add Task
                </Button>
              )}
            </div>
            <SchedulesSection
              companyId={companyId}
              schedules={schedules}
              isAdmin={isAdmin}
              onDeleteSchedule={id => deleteScheduleMutation.mutate(id)}
            />
          </div>
        )}

        {/* ── Communications tab (kept mounted once visited; hidden, not unmounted) ── */}
        {commVisited && (
          // display:contents — the wrapper generates no box of its own, so the tab's
          // children lay out exactly as if they were still direct children of the
          // scroll container: the detail view's `h-full` still resolves against it,
          // the chat view's `sticky top-0` still sticks to it, and the `-mx-6 -mt-5`
          // bleeds still reach its padding edge. A real div would break all three.
          // `hidden` drops the subtree from layout while keeping the React tree —
          // and therefore all of the tab's state — alive.
          //
          // `key` is load-bearing: this page reuses one component instance across
          // /companies/:id (see the [companyId] effect above), so without it a kept-
          // alive tab would carry company A's open message into company B.
          <div className={tab === 'communications' ? 'contents' : 'hidden'}>
            <CommunicationsTab
              key={companyId}
              companyId={companyId}
              isAdmin={isAdmin}
              assignedToMe={company.assignedUsers.some(u => u.id === user?.id)}
              active={tab === 'communications'}
            />
          </div>
        )}
      </div>

      <AddTaskDialog open={addTaskOpen} onOpenChange={setAddTaskOpen} companyId={companyId} />

      <DomainMailboxDialog
        open={domainMailOpen}
        onOpenChange={setDomainMailOpen}
        companyId={companyId}
        currentAddress={gmailAccount?.emailAddress ?? gmailAccount?.gmailAddress ?? null}
        currentProvider={gmailAccount?.provider ?? null}
        defaultName={company?.businessName}
      />

      {/* Disconnect Gmail confirmation */}
      <DisconnectMailboxDialog
        open={disconnectGmailConfirmOpen}
        onOpenChange={setDisconnectGmailConfirmOpen}
        gmailAccount={gmailAccount}
        pending={disconnectGmailMutation.isPending}
        onConfirm={() =>
          disconnectGmailMutation.mutate(undefined, {
            onSuccess: () => setDisconnectGmailConfirmOpen(false),
          })
        }
      />

      {/* Delete company confirmation */}
      <DeleteCompanyDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        businessName={company.businessName}
        pending={deleteCompanyMutation.isPending}
        error={deleteCompanyMutation.isError ? (deleteCompanyMutation.error as Error) : null}
        onConfirm={() =>
          deleteCompanyMutation.mutate(companyId, {
            onSuccess: () => navigate('/dashboard'),
          })
        }
      />

      {/* Request #70: the company's receipts, beside the bug button. */}
      {isAdmin && qbBooks && <QbReceiptButton companyId={companyId} />}

      {/* Permanent delete confirmation (for archived companies) */}
      <ConfirmDialog
        open={showPermDeleteConfirm}
        onOpenChange={setShowPermDeleteConfirm}
        title="Delete Permanently"
        confirmLabel={permDeleteMutation.isPending ? 'Deleting…' : 'Delete Permanently'}
        pending={permDeleteMutation.isPending}
        error={permDeleteMutation.isError && (
          <p className="text-xs text-destructive">
            {permDeleteMutation.error instanceof Error ? permDeleteMutation.error.message : 'Error'}
          </p>
        )}
        onConfirm={() =>
          permDeleteMutation.mutate(companyId, {
            onSuccess: () => navigate('/admin/archived'),
          })
        }
      >
        Permanently delete <span className="font-semibold text-foreground">{company.businessName}</span>?
        All associated data (tasks, schedules, notes, links) will be erased and cannot be recovered.
      </ConfirmDialog>
    </div>
  );
}
