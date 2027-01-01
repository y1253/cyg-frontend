import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useRealtimeDownFor } from '@/lib/realtime-status';
import { useNotifications } from '@/context/NotificationContext';
import { useComposer } from '@/context/ComposerContext';
import { fetchDraft } from '@/api/drafts';
import { useGmailAccount } from '@/hooks/gmail/useGmailAccount';
import { useGmailEmails } from '@/hooks/gmail/useGmailEmails';
import { useGmailChats } from '@/hooks/gmail/useGmailChats';
import { useMarkEmailRead } from '@/hooks/gmail/useMarkEmailRead';
import { useMarkEmailUnread } from '@/hooks/gmail/useMarkEmailUnread';
import { useMarkChatRead } from '@/hooks/gmail/useMarkChatRead';
import { useMarkChatUnread } from '@/hooks/gmail/useMarkChatUnread';
import { useMarkEmailComplete } from '@/hooks/gmail/useMarkEmailComplete';
import { useMarkEmailUncomplete } from '@/hooks/gmail/useMarkEmailUncomplete';
import { useMarkChatComplete } from '@/hooks/gmail/useMarkChatComplete';
import { useMarkChatUncomplete } from '@/hooks/gmail/useMarkChatUncomplete';
import { useGmailUnreadCount } from '@/hooks/gmail/useGmailUnreadCount';
import { useGmailUncompletedCount } from '@/hooks/gmail/useGmailUncompletedCount';
import { useCompany } from '@/hooks/companies/useCompany';
import { usePhoneNumber } from '@/hooks/phone/usePhoneNumber';
import { usePhoneTimeline } from '@/hooks/phone/usePhoneTimeline';
import { usePhoneCounts } from '@/hooks/phone/usePhoneCounts';
import { useMarkPhoneItem } from '@/hooks/phone/useMarkPhoneItem';
import { useWhatsAppAccount } from '@/hooks/whatsapp/useWhatsAppAccount';
import { useWhatsAppTimeline } from '@/hooks/whatsapp/useWhatsAppTimeline';
import { useWhatsAppCounts } from '@/hooks/whatsapp/useWhatsAppCounts';
import { useMarkWhatsAppItem } from '@/hooks/whatsapp/useMarkWhatsAppItem';
import { useStartCall } from '@/hooks/phone/useStartCall';
import { useRingingCall } from '@/hooks/phone/useRingingCall';
import { useActiveCall } from '@/hooks/phone/useActiveCall';
import { useSoftphone, useSoftphoneActions } from '@/context/SoftphoneContext';
import { useTemplateSubmissions } from '@/hooks/whatsapp/useTemplateSubmissions';
import { useDismissTemplateSubmission } from '@/hooks/whatsapp/useDismissTemplateSubmission';
import { unlockAudio } from '@/lib/notificationSound';
import { fetchAuthUrl } from '@/api/gmail';
import { fetchLatestPreview } from '@/api/communications';
import { messagePreview } from '@/lib/notificationText';
import type { EmailProvider } from '@/api/gmail';
import { useAttachmentViewer } from './AttachmentViewerContext';
import { CompleteConfirmDialog } from './CompleteConfirmDialog';
import { CompleteUntilConfirmDialog } from './CompleteUntilConfirmDialog';
import { ChatThreadView } from './communications/ChatThreadView';
import { ConnectAccountPanel } from './communications/ConnectAccountPanel';
import { EmailThreadView } from './communications/EmailThreadView';
import { SmsThreadView } from './communications/SmsThreadView';
import { SupportThreadView } from './communications/SupportThreadView';
import { useSupportConversations } from '@/hooks/ai-support/useSupportConversations';
import { WhatsAppThreadView } from './communications/WhatsAppThreadView';
import { CallDetailView } from './communications/CallDetailView';
import { ComposeSmsDialog } from './communications/ComposeSmsDialog';
import { ComposeWhatsAppDialog } from './communications/ComposeWhatsAppDialog';
import { RingingCallBanner } from './communications/RingingCallBanner';
import { ActiveCallBanner } from './communications/ActiveCallBanner';
import { callBlockedReason, shouldShowActiveBanner } from './communications/call-busy';
import { DialCallDialog } from './communications/DialCallDialog';
import { InboxView } from './communications/InboxView';
import { InboxNotices } from './communications/InboxNotices';
import { CommsHeader } from './communications/CommsHeader';
import { ContactsPanel } from './communications/ContactsPanel';
import { CompanyFilesPanel } from './communications/CompanyFilesPanel';
import { usePersistCommUi, useRestoredCommUi } from './communications/useCommUiState';
import { readIdForSelection } from '@/components/Layout/unread-feed';
import { useMarkUntil } from '@/hooks/communications/useMarkUntil';
import type {
  CompleteUntilTarget,
  UntilAction,
} from '@/api/completeUntil';
import { useListScrollRestore } from './communications/useListScrollRestore';
import { useUnifiedInbox } from './communications/useUnifiedInbox';
import { isPendingId } from './communications/pending-sends';
import { showListSpinner } from './communications/inbox-loading';
import {
  ALL_LABELS, ATTACHMENTS_FOLDER, CONTACTS_FOLDER, FOLDERS, INBOX_TABS, isImplicitlyRead,
  type CompleteTarget, type ItemKind, type KindFilter,
  type Selection, type UnifiedItem,
} from './communications/types';
import {
  EMPTY_FILTERS,
  filterKey,
  filterParams,
  isStructuredSearch,
  type SearchFilters,
} from './communications/search-filters';

interface Props {
  companyId: number;
  isAdmin: boolean;
  /**
   * This company is assigned to the signed-in user. Gates the new-email popup only:
   * a mailbox someone else works should not interrupt you, admin or not. The in-tab
   * banner is unaffected — that is feedback on a screen you are already looking at.
   */
  assignedToMe: boolean;
  /**
   * Communications is the visible tab. The component is kept mounted while hidden
   * (so the open message, folder, search and any in-progress draft survive a tab
   * switch), so anything that should only happen while the user is *looking* at the
   * tab — polling, the SSE stream, scroll restoration — is gated on this, not mount.
   */
  active: boolean;
}

/**
 * The company mailbox: a unified Gmail/Outlook + Chat/Teams inbox, an email
 * conversation view and a chat conversation view.
 *
 * This component is the shell. It owns what all three screens share — which
 * message is open, which folder, the search term, the account itself and the
 * per-message read/complete mutations — and hands the rest to the view that
 * actually renders it. Drafts belong to the view they are typed in, so they reset
 * by unmounting rather than by hand.
 */
export function CommunicationsTab({ companyId, isAdmin, assignedToMe, active }: Props) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const { notifyPush, suppressSource, pendingOpen, clearPendingOpen } =
    useNotifications();
  const { openEmail } = useComposer();
  // Opening a draft is a fetch, so it can fail (an expired token, a draft deleted
  // from the provider's own UI since the list was rendered).
  const [draftOpenError, setDraftOpenError] = useState<string | null>(null);

  const [connecting, setConnecting] = useState(false);
  const [newEmailBanner, setNewEmailBanner] = useState(false);
  // "Connect a mailbox" is a banner now, not a wall — so it needs to be dismissable,
  // and to stay dismissed for the session rather than reappearing on every render.
  const [connectDismissed, setConnectDismissed] = useState(false);
  const [composeSmsOpen, setComposeSmsOpen] = useState(false);
  const [composeWhatsAppOpen, setComposeWhatsAppOpen] = useState(false);
  const [dialOpen, setDialOpen] = useState(false);
  // The message awaiting "mark complete" confirmation (carries kind so the right
  // endpoint is hit). null = no confirm dialog open.
  const [completeTarget, setCompleteTarget] = useState<CompleteTarget | null>(null);

  // ── Which message / folder is open (the restore point) ─────────────────────
  const restored = useRestoredCommUi(companyId);

  /**
   * Which detail view is open, if any — ONE discriminated union rather than a
   * nullable id per kind.
   *
   * With four channels, "exactly one thing is open" maintained by hand across every
   * open/close handler is quadratic and drifts; here the wrong combination cannot be
   * constructed, and each render branch is narrowed to its own fields.
   */
  const [selected, setSelected] = useState<Selection | null>(restored.selected ?? null);
  const [selectedLabel, setSelectedLabel] = useState<string>(
    ALL_LABELS.includes(restored.selectedLabel ?? '') ? restored.selectedLabel! : 'INBOX',
  );
  // Gates the "Mark as unread" button. Opening an email always marks it read, so a
  // restored open email is read by definition — otherwise the button would silently
  // go missing from the toolbar after a reload. (Not worth persisting on its own.)
  const [selectedMsgIsRead, setSelectedMsgIsRead] = useState(
    restored.selected?.kind === 'email',
  );
  // The email thread id, captured from the clicked row so the whole conversation
  // loads in one request. Not persisted: a restored selection falls back to the
  // opened message's own threadId.
  const [restoredThreadId, setRestoredThreadId] = useState<string | null>(null);
  // Inbox search + filter. `searchInput` is the raw box; `searchQuery` is the
  // debounced/committed term sent to the server. `filter` narrows by kind/state.
  const [searchInput, setSearchInput] = useState(restored.searchInput ?? '');
  // Seeded from the restored term too — otherwise the debounce below would render
  // one unfiltered frame before catching up.
  const [searchQuery, setSearchQuery] = useState((restored.searchInput ?? '').trim());
  const [filter, setFilter] = useState<KindFilter>(restored.filter ?? 'all');
  // Advanced-search fields. Committed as a unit when the panel's Search is pressed
  // (the panel holds its own draft), so no debounce is needed here.
  const [filters, setFilters] = useState<SearchFilters>(
    restored.filters ?? EMPTY_FILTERS,
  );
  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  usePersistCommUi(companyId, {
    selectedLabel,
    selected,
    filter,
    searchInput,
    filters,
  });

  // An open attachment preview pauses the thread polls. The overlay itself is
  // immune to refetches (it lives in the app-level provider), but a poll hands the
  // strip new Gmail attachment ids — which would re-fetch a playing audio/video.
  const { item: viewerItem } = useAttachmentViewer();

  const { data: account, isLoading: accountLoading } = useGmailAccount(companyId);
  // Which provider is connected (drives the API base — via the registry in
  // api/gmail.ts — plus all user-facing labels). Defaults to Google when unknown
  // (nothing connected / still loading), which is harmless: no request fires then.
  const provider: EmailProvider = account?.provider ?? 'GOOGLE';
  const providerLabels =
    provider === 'MICROSOFT'
      ? { name: 'Outlook', chat: 'Teams' }
      : provider === 'DOMAIN'
        ? { name: 'CYG mail', chat: 'Chat' }
        : { name: 'Gmail', chat: 'Google Chat' };
  const accountAddress = account?.emailAddress ?? account?.gmailAddress ?? '';
  const cloudLabel = provider === 'MICROSOFT' ? 'OneDrive' : 'Drive';
  // Teams/Chat support. Personal Outlook accounts connect with mail-only scopes
  // (Microsoft Graph doesn't expose personal Teams), so hasChatScope is false —
  // suppress the chat query + banners entirely for them. Gmail always supports chat.
  // step8 (2026-12-15): a CYG mailbox (our own domain) is email only — no chat at all.
  const chatSupported =
    provider !== 'DOMAIN' &&
    (provider !== 'MICROSOFT' || account?.hasChatScope !== false);
  // INBOX, UNCOMPLETED and UNREAD all render the unified email+chat inbox.
  const isInboxLike = INBOX_TABS.includes(selectedLabel);
  // The one tab that is not a mail folder. It renders no messages and fetches nothing
  // from a provider, so it has to be kept out of `emailLabel`'s fall-through below.
  const isContacts = selectedLabel === CONTACTS_FOLDER;
  // The company's bookkeeping files: not a mail folder either, same treatment as Contacts.
  const isFiles = selectedLabel === ATTACHMENTS_FOLDER;
  // UNREAD/UNCOMPLETED are filtered folders whose badge counts the WHOLE mailbox;
  // they get the clamp relaxed + a target-driven auto-load so the list backs the badge.
  const isFilteredFolder =
    selectedLabel === 'UNREAD' || selectedLabel === 'UNCOMPLETED';
  // The Gmail label to actually fetch. UNREAD fetches the unread-filtered inbox
  // directly (Gmail ANDs the labels) so every unread row arrives in ~1 page. UNCOMPLETED
  // has no Gmail label (completed is app state), so it hits a server virtual folder that
  // pages the "INBOX minus completed" id list — every page holds only uncompleted rows,
  // so the list matches the badge exactly. Plain INBOX loads the full inbox.
  const emailLabel =
    selectedLabel === 'UNREAD'
      ? 'INBOX,UNREAD'
      : selectedLabel === 'UNCOMPLETED'
        ? 'UNCOMPLETED'
        : selectedLabel === 'DRAFTS'
          // Gmail's label is DRAFT (singular) and it is what the server branches on
          // to list through drafts.list rather than messages.list -- which is what
          // makes each row carry its DRAFT id, the only id a draft write accepts.
          // MicrosoftService.folderFor accepts either spelling.
          ? 'DRAFT'
          : isInboxLike
            ? 'INBOX'
            : selectedLabel;
  const searchPlaceholder =
    selectedLabel === 'INBOX'
      ? 'Search all mail…'
      : isInboxLike
        ? 'Search inbox…'
        : `Search ${(FOLDERS.find((f) => f.id === selectedLabel)?.label ?? '').toLowerCase()}…`;

  // Search is server-side (Gmail `q`), so it covers the whole folder, not just
  // the pages loaded so far. Every folder has a search box.
  const activeSearch = searchQuery || undefined;
  // The advanced panel is a search too. While one is on, only sources the server
  // actually searched may be listed (queue bug #1): an unsearched calls / WhatsApp /
  // chat stream padded the results AND, through the clamp, hid the older matches.
  const structuredSearch = isStructuredSearch(filters);
  const searching = !!activeSearch || structuredSearch;

  // Emails + chats are infinite queries; older pages load on scroll. Chats only
  // exist in the inbox, and searching them costs a server-side in-memory scan —
  // so don't pay for it while the user is sitting in Sent/Spam/Trash.
  // Gated on `account` too so the very first fetch waits until the provider is
  // known (the api base is chosen from it), avoiding a stray /api/gmail hit for an
  // Outlook company on mount.
  // Advanced filters override the folder's own label when a mail scope is picked
  // ("All Mail", "Sent"…) — the server maps it onto the label both providers read.
  // A search from the Inbox tab looks through ALL mail (minus spam / trash), like
  // Gmail's own box: an older email that was archived is no longer in INBOX and could
  // never match (queue bug #1). A scope picked in the panel still wins.
  const searchFilters: SearchFilters =
    selectedLabel === 'INBOX' && searching && filters.scope === 'inbox'
      ? { ...filters, scope: 'all' }
      : filters;
  const searchParams = filterParams(searchFilters);
  const searchKey = filterKey(searchFilters);
  const emailQuery = useGmailEmails(
    companyId,
    emailLabel,
    activeSearch,
    // `!isContacts` is load-bearing: `emailLabel` falls through to `selectedLabel` for
    // any folder that is not one of the special cases, so without this the Contacts tab
    // would ask Gmail/Graph for a label literally named CONTACTS on every open. The same
    // goes for ATTACHMENTS.
    active && !!account && !isContacts && !isFiles,
    searchParams,
    searchKey,
  );
  const chatQuery = useGmailChats(
    companyId,
    account,
    // A structured query is Gmail/Graph operator syntax. Chat search is a plain
    // substring scan over sender/space/text, so handing it one could only ever
    // produce garbage matches — search chats by free text alone.
    isInboxLike && !structuredSearch ? activeSearch : undefined,
    // Off for a structured search rather than run unsearched — every chat would
    // otherwise show among the results.
    active && chatSupported && !filters.excludeChats && !structuredSearch,
  );

  const { data: unreadData } = useGmailUnreadCount(companyId, account);
  const { data: uncompletedData } = useGmailUncompletedCount(companyId, account);

  // Phone lives beside the mailbox, not inside it: a company can have a support
  // number and no mailbox, or the reverse. `hasNumber` gates the query so a company
  // without one never pays for a request that can only ever return an empty page.
  /**
   * The support number, WITHOUT waiting a round trip to learn it.
   *
   * `usePhoneTimeline` and `usePhoneCounts` are gated on this, so while
   * `usePhoneNumber` was in flight the phone source sat disabled and only began
   * loading once it answered — a serialized hop in front of the request that
   * matters, and the reason phone rows always arrived last on a cold open.
   *
   * `Company.supportNumber` is a server-written MIRROR of the active
   * SupportNumber row, and the parent page has already loaded the company, so
   * this is a cache read costing nothing. The authoritative row still wins the
   * moment it lands — `undefined` means "not answered yet", which is what
   * distinguishes it from a company that genuinely has no number.
   */
  const { data: company } = useCompany(companyId);
  const { data: supportNumberRow } = usePhoneNumber(companyId);
  const supportNumber =
    supportNumberRow !== undefined
      ? (supportNumberRow?.phoneNumber ?? null)
      : (company?.supportNumber ?? null);
  const phoneQuery = usePhoneTimeline(companyId, !!supportNumber, active);
  const { data: phoneCountData } = usePhoneCounts(companyId, !!supportNumber, active);

  // WhatsApp is NOT gated on a connection: its rows are persisted on our side, so a
  // company that disconnected still shows its history, and each request is one indexed
  // query on our own database rather than a paid provider fan-out.
  const { data: whatsappAccount, isError: whatsappAccountError } =
    useWhatsAppAccount(companyId);
  const whatsappQuery = useWhatsAppTimeline(companyId, active);
  const { data: whatsappCountData } = useWhatsAppCounts(companyId, active);
  // What the owner and the AI say to each other: shown, never counted (the AI handles it).
  const supportQuery = useSupportConversations(companyId, active);
  const hasSupport = (supportQuery.data?.length ?? 0) > 0;
  const hasWhatsApp =
    !!whatsappAccount || (whatsappQuery.data?.pages?.[0]?.items.length ?? 0) > 0;

  // Badges count every channel, so the phone and WhatsApp contributions are added to the
  // mailbox's.
  const unreadCount =
    (unreadData?.count ?? 0) +
    (phoneCountData?.unread ?? 0) +
    (whatsappCountData?.unread ?? 0);
  const uncompletedCount =
    (uncompletedData?.count ?? 0) +
    (phoneCountData?.uncompleted ?? 0) +
    (whatsappCountData?.uncompleted ?? 0);

  const {
    emailItems, chatItems, phoneItems, whatsappItems, visibleItems, loadMoreRef,
    emailHasNext, emailFetchingNext, anyFetchingNext, allExhausted, loaderStopped, loadOlder,
  } = useUnifiedInbox({
    emailQuery,
    chatQuery,
    phoneQuery,
    // Calls / texts and WhatsApp have no server-side search; an unsearched source
    // would pad every result and pin the clamp above the older matches.
    phoneEnabled: !!supportNumber && !searching,
    whatsappQuery,
    whatsappEnabled: !searching,
    supportQuery,
    isInboxLike,
    isFilteredFolder,
    selectedLabel,
    activeSearch,
    searching,
    filter,
    targetCount:
      selectedLabel === 'UNREAD'
        ? unreadCount
        : selectedLabel === 'UNCOMPLETED'
          ? uncompletedCount
          : undefined,
    // One key instead of one dep per kind: the observer only needs to know that the
    // list unmounted and came back, not which view was open.
    detailOpenKey: selected ? `${selected.kind}:${JSON.stringify(selected)}` : null,
  });

  const { listRootRef, saveListScroll } = useListScrollRestore({
    active,
    listOpen: selected === null,
  });

  // ── Per-message state mutations (shared by the list, both detail views and bulk) ──
  const markReadMutation = useMarkEmailRead(companyId);
  const markUnreadMutation = useMarkEmailUnread(companyId);
  const markChatReadMutation = useMarkChatRead(companyId);
  const markChatUnreadMutation = useMarkChatUnread(companyId);
  const markEmailCompleteMutation = useMarkEmailComplete(companyId);
  const markEmailUncompleteMutation = useMarkEmailUncomplete(companyId);
  const markChatCompleteMutation = useMarkChatComplete(companyId);
  const markChatUncompleteMutation = useMarkChatUncomplete(companyId);
  const markPhoneRead = useMarkPhoneItem(companyId, 'read');
  const markPhoneUnread = useMarkPhoneItem(companyId, 'unread');
  const markPhoneComplete = useMarkPhoneItem(companyId, 'complete');
  const markPhoneUncomplete = useMarkPhoneItem(companyId, 'uncomplete');
  const markWhatsAppRead = useMarkWhatsAppItem(companyId, 'read');
  const markWhatsAppUnread = useMarkWhatsAppItem(companyId, 'unread');
  const markWhatsAppComplete = useMarkWhatsAppItem(companyId, 'complete');
  const markWhatsAppUncomplete = useMarkWhatsAppItem(companyId, 'uncomplete');
  const startCallMutation = useStartCall(companyId);

  // ── A call ringing THIS company, answerable from here ─────────────────────
  // Gated on the softphone actually holding an unpaired INVITE. Every registered
  // browser receives every INVITE (one shared SIP credential), but only a browser that
  // has one can accept it — so with nothing held there is nothing to ask about, and the
  // query stays idle. `phase !== 'idle'` means this browser is already showing the call
  // in the floating overlay, or is on another call.
  const { calls: localCalls, hasHeldInvite } = useSoftphone();
  const { answerHeld, beginDialing } = useSoftphoneActions();
  const [ignoredCallSid, setIgnoredCallSid] = useState<string | null>(null);

  const { data: ringingCall } = useRingingCall(
    companyId,
    hasHeldInvite && active && !!supportNumber,
  );
  /**
   * ⚠️ No longer gated on `callPhase === 'idle'`.
   *
   * That gate meant an admin already on a call could not pick up a second one from the
   * company tab — which is precisely what call waiting exists to allow. What replaces it
   * is narrower and truer: hide the banner for a call the softphone has ALREADY paired,
   * because that one is showing in the floating overlay with better controls than this
   * banner has.
   */
  const showRinging =
    !!ringingCall &&
    hasHeldInvite &&
    !localCalls.some((c) => c.info.callSid === ringingCall.callSid) &&
    ringingCall.callSid !== ignoredCallSid;

  /**
   * Rendered in EVERY branch below, not just the inbox.
   *
   * The tab is an early-return router — loading, connect panel, four detail views, the
   * inbox — so a banner wired only into `InboxView` would vanish the moment somebody
   * opened an email, which is exactly when a call is most likely to arrive unnoticed.
   */
  // ── Is this company's line already on a call — anywhere, for anyone? ─────────
  // Polled regardless of this browser's own state: the point is to see a call somebody
  // ELSE is on (an admin watching, or the same user in another tab) and to stop anyone
  // dialling out from a number that is in use. `call-busy.ts` holds the rule.
  const { data: activeCall } = useActiveCall(companyId, active && !!supportNumber);
  const localCall = {
    calls: localCalls.map((c) => ({
      companyId: c.info.companyId,
      kind: c.info.kind,
    })),
  };
  const callBlocked = callBlockedReason({
    activeCall,
    local: localCall,
    companyId,
    starting: startCallMutation.isPending,
  });
  const showActive =
    shouldShowActiveBanner(activeCall, localCall, companyId, hasHeldInvite) &&
    // An admin offered Answer for a ring does not also need "a call is ringing".
    !(showRinging && ringingCall?.callSid === activeCall?.callSid);

  // A dial refused by the server (the busy poll had not caught up) from a row or a detail
  // view has no dialog to show its error in, so it is shown with the banners.
  const callError = (startCallMutation.error as Error | null)?.message ?? null;

  const ringingBanner =
    showRinging || showActive || callError ? (
      <>
        {showRinging && (
          <RingingCallBanner
            call={ringingCall}
            onAnswer={() => answerHeld(ringingCall)}
            onDecline={() => setIgnoredCallSid(ringingCall.callSid)}
          />
        )}
        {showActive && activeCall && <ActiveCallBanner call={activeCall} />}
        {callError && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            <span>{callError}</span>
            <button
              type="button"
              className="shrink-0 font-medium underline-offset-2 hover:underline"
              onClick={() => startCallMutation.reset()}
            >
              Dismiss
            </button>
          </div>
        )}
      </>
    ) : null;

  /**
   * Dial a number from a row or a detail view.
   *
   * `unlockAudio()` runs HERE, synchronously inside the click, and not when the call
   * connects: browsers only grant audio playback and microphone access off a real user
   * gesture, and by the time SignalWire rings this browser back the click is seconds
   * old. Skipping it produces a call that connects with no sound and no obvious cause.
   */
  /**
   * Ignores a second press while the first call is still being placed.
   *
   * A ref, not `startCallMutation.isPending`: two click events can both run before React
   * re-renders with the new mutation state, and each would place its own call. Two calls
   * ring two browsers, bill twice, and leave the overlay pairing an INVITE with whichever
   * event arrived last — so add call, transfer and hold then act on a dead leg.
   *
   * `onSettled` clears it on failure too, so retrying after an error is never swallowed.
   */
  /**
   * The templates this company submitted, for the strip above the list.
   *
   * Gated like the WhatsApp source itself: a submission is not a search result, and it
   * could never be a missed call. Mounted with the INBOX rather than with the picker,
   * which is the whole point — the picker's dialog closing used to stop the status poll.
   */
  // Management only. Smart send creates templates in the background so that nobody
  // else ever has to see one; for everyone else this strip would be template jargon
  // ("cyg_documents_needed · waiting for Meta to review") about messages they simply sent.
  const templateSubmissionsQuery = useTemplateSubmissions(
    companyId,
    active && !activeSearch && isAdmin,
  );
  const dismissTemplate = useDismissTemplateSubmission(companyId);

  const startingCallRef = useRef(false);
  const startCall = startCallMutation.mutate;
  const handleCall = useCallback(
    (number: string, name?: string) => {
      // Every call button goes through here, so this one check covers a button whose
      // disabled state has not re-rendered yet. The server refuses a busy dial as well.
      if (startingCallRef.current || callBlocked) return;
      startingCallRef.current = true;
      unlockAudio();
      // Synchronously in the click, beside unlockAudio and BEFORE the request: the card
      // exists to fill the gap the request itself is most of.
      const dial = beginDialing({
        companyId,
        companyName: company?.businessName ?? '',
        to: number,
        // A saved contact's name (from the contacts list); the server sends the same
        // name as `toName` once the call is placed.
        peerName: name ?? null,
        kind: 'company',
        cancelled: false,
      });
      startCall(number, {
        onSuccess: (res) => dial.placed(res.callSid),
        // Only on failure. On success the card stays up until the INVITE pairs, which is
        // the whole gap this exists to cover.
        onError: () => dial.done(),
        onSettled: () => {
          startingCallRef.current = false;
        },
      });
    },
    [startCall, callBlocked, beginDialing, companyId, company?.businessName],
  );

  /**
   * The account header, and the two dialogs its buttons open.
   *
   * Built here for the SAME reason as `ringingBanner` above: it used to live inside
   * `InboxView`, so it existed in exactly one branch of this router and vanished the
   * moment the Contacts tab was opened. Rendered on the two LIST branches — inbox and
   * contacts — and deliberately not on the four detail views, which have their own.
   *
   * ⚠️ `DialCallDialog` and `ComposeSmsDialog` travel WITH it. They used to be mounted
   * only in the inbox return, so a "New call" button rendered anywhere else would set
   * state whose dialog never mounts — a button that visibly does nothing.
   */
  const headerBar = (
    <>
      <CommsHeader
        companyId={companyId}
        isAdmin={isAdmin}
        account={account ?? null}
        accountAddress={accountAddress}
        providerLabels={providerLabels}
        supportNumber={supportNumber}
        onCompose={() =>
          account &&
          openEmail({
            companyId,
            fromAddress: accountAddress,
            cloudLabel,
            signatureHtml: account.signatureHtml,
          })
        }
        onNewCall={supportNumber ? () => setDialOpen(true) : undefined}
        onComposeSms={supportNumber ? () => setComposeSmsOpen(true) : undefined}
        onComposeWhatsApp={
          whatsappAccount ? () => setComposeWhatsAppOpen(true) : undefined
        }
        callBlockedReason={callBlocked}
      />
      {supportNumber && (
        <DialCallDialog
          open={dialOpen}
          onOpenChange={setDialOpen}
          supportNumber={supportNumber}
          onDial={handleCall}
          pending={startCallMutation.isPending}
          error={(startCallMutation.error as Error)?.message ?? null}
          blockedReason={callBlocked}
        />
      )}
      {supportNumber && (
        <ComposeSmsDialog
          open={composeSmsOpen}
          onOpenChange={setComposeSmsOpen}
          companyId={companyId}
          supportNumber={supportNumber}
          onSent={(peer, at) => {
            setComposeSmsOpen(false);
            // Drop straight into the conversation just started, the way sending an
            // email opens nothing but sending a chat leaves you in the thread.
            setSelected({ kind: 'sms', peer, msgId: '', msgTime: at });
          }}
        />
      )}
      {whatsappAccount && (
        <ComposeWhatsAppDialog
          open={composeWhatsAppOpen}
          onOpenChange={setComposeWhatsAppOpen}
          companyId={companyId}
          displayNumber={whatsappAccount.displayPhoneNumber}
          onSent={(peer, at) => {
            setComposeWhatsAppOpen(false);
            setSelected({ kind: 'whatsapp', peer, msgId: '', msgTime: at });
          }}
        />
      )}
    </>
  );

  // First error across the per-message state toggles. These calls silently ignored
  // non-OK responses until now, which is what made a failed "mark complete" look
  // like it had worked until the next refresh.
  const stateError =
    (
      markEmailCompleteMutation.error ??
      markEmailUncompleteMutation.error ??
      markChatCompleteMutation.error ??
      markChatUncompleteMutation.error ??
      markReadMutation.error ??
      markUnreadMutation.error
    )?.message ?? null;

  const resetStateErrors = () => {
    markEmailCompleteMutation.reset();
    markEmailUncompleteMutation.reset();
    markChatCompleteMutation.reset();
    markChatUncompleteMutation.reset();
    markReadMutation.reset();
    markUnreadMutation.reset();
  };

  // ── SSE: real-time inbox updates ───────────────────────────────────────────
  const sseFallback = useRealtimeDownFor();
  // Closed while the tab is hidden — all it does then is mark a disabled query
  // stale (which re-enabling does anyway) and flash a banner nobody can see. The
  // unread/uncompleted badges are driven by their own count queries, which keep
  // polling from CompanyDetailPage regardless.
  useEffect(() => {
    // SSE is a Gmail-only push channel (Pub/Sub). Outlook has no equivalent here —
    // it relies on the 15s polling on the email/chat queries instead.
    // step2.md (2026-11-05): a FALLBACK only — opened while the realtime socket is down.
    // The socket's `email` topic already invalidates the same queries, and each open
    // stream held one of Chrome's six per-host connections shared by every tab. While the
    // socket is up the "new email" popup comes from the inbox-summary poll diff instead.
    if (!active || !account || !token || provider !== 'GOOGLE' || !sseFallback)
      return;
    const es = new EventSource(
      `/api/gmail/companies/${companyId}/events?token=${encodeURIComponent(token)}`,
    );
    es.onmessage = (e: MessageEvent<string>) => {
      try {
        const data = JSON.parse(e.data) as { type: string };
        if (data.type === 'new-email') {
          void qc.invalidateQueries({ queryKey: ['gmail-emails', companyId] });
          void qc.invalidateQueries({ queryKey: ['gmail-unread-count', companyId] });
          // The dashboard badge reads this map, and it wasn't being refreshed here —
          // so a pushed email only showed up on the badge a poll cycle later.
          void qc.invalidateQueries({ queryKey: ['inbox-summary'] });
          setNewEmailBanner(true);
          setTimeout(() => setNewEmailBanner(false), 5000);
          // Sound/desktop alert. Fires even though this tab is what's on screen —
          // the banner above and the alert are deliberately not exclusive. Stamping
          // the company as the source also stops the slower count poll from
          // announcing this same email a second time.
          if (assignedToMe) {
            // Stamp the source NOW, not after the await below. notifyPush stamps it
            // too, but the preview fetch can take seconds, and the 60s count poll
            // landing inside that window would announce this same email twice.
            suppressSource(`company:${companyId}`);
            // Same preview fetch the cross-company poll uses, so a pushed popup and
            // a polled one read identically. The body used to be the mailbox
            // address, which said nothing about the message that just landed.
            void (async () => {
              const preview = await fetchLatestPreview(token, companyId);
              notifyPush({
                source: `company:${companyId}`,
                title: 'New email',
                body: preview ? messagePreview(preview) : 'New message',
                tag: `cyg-company-${companyId}`,
                route: {
                  kind: 'company',
                  companyId,
                  tab: 'communications',
                },
              });
            })();
          }
        }
      } catch {
        // ignore parse errors
      }
    };
    return () => es.close();
  }, [
    active,
    account,
    assignedToMe,
    companyId,
    token,
    qc,
    provider,
    notifyPush,
    suppressSource,
    sseFallback,
  ]);

  const handleConnect = useCallback(
    async (prov: EmailProvider = 'GOOGLE', kind: 'work' | 'personal' = 'work') => {
      if (!token) return;
      setConnecting(true);
      try {
        const { authUrl } = await fetchAuthUrl(token, companyId, prov, kind);
        const popup = window.open(authUrl, `${prov}-oauth`, 'width=500,height=600');
        // The server sweeps the backlog to "completed" on every connect, so refresh
        // the account, lists and badges. The sweep is async and may still be running;
        // the 15s poll on emails/chats catches the remainder.
        const refreshAfterConnect = () => {
          for (const key of [
            ['gmail-account', companyId],
            ['gmail-emails', companyId],
            ['gmail-chats', companyId],
            ['gmail-unread-count', companyId],
            ['gmail-uncompleted-count', companyId],
            ['inbox-summary'],
          ]) {
            void qc.invalidateQueries({ queryKey: key });
          }
        };
        let settled = false;
        const teardown = () => {
          clearInterval(poll);
          clearTimeout(safety);
          window.removeEventListener('message', onMessage);
          window.removeEventListener('focus', onReturn);
          document.removeEventListener('visibilitychange', onVisible);
        };
        // Terminal: a definitive connect signal — refetch, stop, and clean up.
        const finish = () => {
          if (settled) return;
          settled = true;
          refreshAfterConnect();
          setConnecting(false);
          teardown();
        };
        // Non-terminal: the user returned to the app (focus / tab visible). Re-check
        // the account — if OAuth finished, the refetch flips the UI to the inbox; if
        // not yet, keep listening (a later return will catch it). Deliberately does
        // NOT tear down, so an early focus (before OAuth completes) can't drop the
        // real completion. This is the COOP-proof path: when a production
        // Cross-Origin-Opener-Policy header severs window.opener, both postMessage
        // and popup.closed silently fail, so returning focus is the only signal.
        const onReturn = () => {
          if (settled) return;
          refreshAfterConnect();
          setConnecting(false);
        };
        const onMessage = (e: MessageEvent<{ type: string }>) => {
          if (e.origin !== window.location.origin) return;
          const t = e.data?.type;
          if (
            t === 'gmail-connected' ||
            t === 'gmail-error' ||
            t === 'microsoft-connected' ||
            t === 'microsoft-error'
          ) {
            finish();
          }
        };
        const onVisible = () => {
          if (document.visibilityState === 'visible') onReturn();
        };
        window.addEventListener('message', onMessage);
        window.addEventListener('focus', onReturn);
        document.addEventListener('visibilitychange', onVisible);
        const poll = setInterval(() => {
          // Fallback: the postMessage from the success page can be missed (origin
          // guard, or the popup closing before the message is delivered).
          if (popup?.closed) finish();
        }, 500);
        // Safety net so the focus/visibility listeners can't leak if no terminal
        // signal ever arrives (e.g. COOP + the user never reopens the popup).
        const safety = setTimeout(teardown, 10 * 60 * 1000);
      } catch {
        setConnecting(false);
      }
    },
    [token, companyId, qc],
  );

  // ── Opening one message from the notification bell ──────────────────────────
  // Runs on mount AND on change, so arriving at a new company and clicking a row for the
  // company already on screen are one code path — the second is the case a localStorage
  // restore point cannot serve, since `useRestoredCommUi` reads only once per mount.
  //
  // `appliedSeq` is what stops a replay: `pendingOpen` stays set until the tab that owns
  // the selection clears it, so without the ref, navigating away and back would reopen a
  // message the user had already closed.
  const appliedSeq = useRef(0);
  useEffect(() => {
    if (!pendingOpen || pendingOpen.scope !== 'company') return;
    if (pendingOpen.companyId !== companyId) return;
    if (pendingOpen.seq === appliedSeq.current) return;
    appliedSeq.current = pendingOpen.seq;

    const selection = pendingOpen.selection;
    // INBOX, because the row has to be listable where the user lands — somebody parked in
    // DRAFTS or a filtered folder would otherwise arrive where it does not appear.
    setSelectedLabel('INBOX');
    setRestoredThreadId(selection.kind === 'email' ? selection.threadId : null);
    setSelectedMsgIsRead(selection.kind === 'email');
    setSelected(selection);
    // The same choke point a row click uses, keyed by the STATE id: `msgId` for
    // email/chat/sms, but `itemId` for a call — its bare `sid` is not what
    // ChatMessageReadState / MessageCompletedState hold.
    stateMutations[selection.kind].read(readIdForSelection(selection));
    clearPendingOpen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingOpen, companyId]);

  // ── Open / close handlers ──────────────────────────────────────────────────
  const closeDetail = () => setSelected(null);

  /**
   * Per-kind state mutations, looked up rather than chained through `kind === 'x' ?`.
   *
   * Four channels × four actions is sixteen combinations; as nested ternaries that is
   * unreadable, and every new channel would have to be threaded through five separate
   * call sites. Adding a row to this table is the whole change instead.
   */
  const stateMutations: Record<
    ItemKind,
    { read: (id: string) => void; unread: (id: string) => void;
      complete: (id: string) => void; uncomplete: (id: string) => void }
  > = {
    email: {
      read: (id) => markReadMutation.mutate(id),
      unread: (id) => markUnreadMutation.mutate(id),
      complete: (id) => markEmailCompleteMutation.mutate(id),
      uncomplete: (id) => markEmailUncompleteMutation.mutate(id),
    },
    chat: {
      read: (id) => markChatReadMutation.mutate(id),
      unread: (id) => markChatUnreadMutation.mutate(id),
      complete: (id) => markChatCompleteMutation.mutate(id),
      uncomplete: (id) => markChatUncompleteMutation.mutate(id),
    },
    call: {
      read: (id) => markPhoneRead.mutate(id),
      unread: (id) => markPhoneUnread.mutate(id),
      complete: (id) => markPhoneComplete.mutate(id),
      uncomplete: (id) => markPhoneUncomplete.mutate(id),
    },
    // Calls and texts share one endpoint and one set of mutations — the item id
    // already carries which it is.
    sms: {
      read: (id) => markPhoneRead.mutate(id),
      unread: (id) => markPhoneUnread.mutate(id),
      complete: (id) => markPhoneComplete.mutate(id),
      uncomplete: (id) => markPhoneUncomplete.mutate(id),
    },
    whatsapp: {
      read: (id) => markWhatsAppRead.mutate(id),
      unread: (id) => markWhatsAppUnread.mutate(id),
      complete: (id) => markWhatsAppComplete.mutate(id),
      uncomplete: (id) => markWhatsAppUncomplete.mutate(id),
    },
    // Always read and completed: nothing to mark.
    support: {
      read: () => undefined,
      unread: () => undefined,
      complete: () => undefined,
      uncomplete: () => undefined,
    },
  };

  /**
   * Open a draft back into a compose window.
   *
   * A draft is not a conversation to read, so it must NOT go to EmailThreadView. Its
   * content is fetched rather than taken from the row: the list carries a snippet and
   * recipients, and reopening a draft has to restore the full body.
   */
  const openDraftRow = (draftId: string) => {
    if (!account || !token) return;
    void (async () => {
      try {
        const detail = await fetchDraft(token, companyId, draftId);
        openEmail({
          companyId,
          fromAddress: accountAddress,
          cloudLabel,
          signatureHtml: account.signatureHtml,
          openDraft: {
            draftId: detail.draftId,
            messageId: detail.messageId,
            attachments: detail.attachments,
            to: detail.to,
            cc: detail.cc,
            bcc: detail.bcc,
            subject: detail.subject,
            bodyHtml: detail.bodyHtml,
            hasAttachments: detail.attachments.length > 0,
          },
        });
      } catch (err) {
        setDraftOpenError(
          err instanceof Error ? err.message : "Couldn't open that draft.",
        );
      }
    })();
  };

  const handleOpenItem = (item: UnifiedItem) => {
    saveListScroll();
    // A draft is your own unsent message: nothing to mark read, and the row opens a
    // composer rather than a thread.
    if (selectedLabel === 'DRAFTS' && item.kind === 'email') {
      openDraftRow(item.data.id);
      return;
    }
    // A queued WhatsApp smart send (`pending:outbox:…`) opens its conversation with NO
    // anchor: the row disappears the moment the message is sent, and a persisted
    // `pending:` anchor would point at something that no longer exists.
    if (item.kind === 'whatsapp' && isPendingId(item.data.id)) {
      setSelected({
        kind: 'whatsapp',
        peer: item.data.peer,
        msgId: '',
        msgTime: new Date().toISOString(),
      });
      return;
    }
    if (!item.data.isRead) stateMutations[item.kind].read(item.data.id);
    switch (item.kind) {
      case 'email':
        setRestoredThreadId(item.data.threadId || null);
        // Always read after opening (auto-marked, or was already read).
        setSelectedMsgIsRead(true);
        setSelected({
          kind: 'email',
          msgId: item.data.id,
          threadId: item.data.threadId || null,
        });
        break;
      case 'chat':
        setSelected({
          kind: 'chat',
          spaceId: item.data.spaceId,
          msgId: item.data.id,
          // Anchor: messages after this are dimmed.
          msgTime: item.data.createTime,
        });
        break;
      case 'sms':
        setSelected({
          kind: 'sms',
          peer: item.data.counterparty,
          msgId: item.data.id,
          msgTime: item.data.at,
        });
        break;
      case 'whatsapp':
        setSelected({
          kind: 'whatsapp',
          peer: item.data.peer,
          msgId: item.data.id,
          // Anchor: messages after this are dimmed.
          msgTime: item.data.at,
        });
        break;
      case 'call':
        setSelected({ kind: 'call', sid: item.data.sid, itemId: item.data.id });
        break;
      case 'support':
        setSelected({ kind: 'support', conversationId: item.data.conversationId });
        break;
    }
  };

  const handleToggleRead = (item: UnifiedItem) => {
    const { isRead, id } = item.data;
    const m = stateMutations[item.kind];
    (isRead ? m.unread : m.read)(id);
  };

  // Marking complete asks for confirmation first; un-completing is a direct toggle.
  const uncomplete = (kind: ItemKind, id: string) =>
    stateMutations[kind].uncomplete(id);

  /**
   * "Complete till here" — the range version, which is a different confirmation.
   *
   * Kept beside `completeTarget` rather than folded into it: that one carries a single
   * id and every consumer reads it as such, while this needs the anchor AND the count to
   * word its dialog. Two small states beat one that means two things.
   */
  const [untilTarget, setUntilTarget] = useState<
    { target: CompleteUntilTarget; count: number; action: UntilAction } | null
  >(null);
  const completeUntil = useMarkUntil('complete');
  const readUntil = useMarkUntil('read');

  const confirmUntil = () => {
    if (!untilTarget) return;
    const { target, action } = untilTarget;
    (action === 'read' ? readUntil : completeUntil).mutate(target);
    setUntilTarget(null);
    // ⚠️ Only COMPLETING sends the reader back to the inbox. Completing clears the thread
    // off the worklist, so staying in it is staying somewhere that no longer belongs
    // there; marking read changes nothing about whether the conversation is still open
    // work, and closing it would throw away the reader's place for no reason.
    if (action === 'complete') closeDetail();
  };

  const confirmComplete = () => {
    if (!completeTarget) return;
    const { kind, id, fromDetail } = completeTarget;
    stateMutations[kind].complete(id);
    setCompleteTarget(null);
    // If confirmed from inside an open message, also exit back to the inbox
    // (so we don't re-prompt on the row).
    if (fromDetail) closeDetail();
  };

  // Fan a single action out over the selected messages, dispatching the matching
  // existing (optimistic, self-invalidating) mutation per id by its kind. Note:
  // email read/unread hits the Gmail API once per message — fine for this small
  // admin tool; there is no batch endpoint. read/unread run immediately;
  // complete/uncomplete are routed through a confirm dialog first (in InboxView).
  const runBulk = (
    action: 'read' | 'unread' | 'complete' | 'uncomplete',
    items: UnifiedItem[],
  ) => {
    // Dispatched off each item's own `kind`, which the caller already carries — the
    // id shape is never inspected to work out what a row is.
    //
    // Implicitly-read rows are dropped from an `unread` fan-out: the server rebuilds them
    // as read whatever the state table says, so the mutation would flip the row and let it
    // bounce back on the next refetch. The row-level control is hidden for the same reason
    // (`InboxRow`), and this is the third way to reach it.
    const targets =
      action === 'unread' ? items.filter((it) => !isImplicitlyRead(it)) : items;
    for (const it of targets) stateMutations[it.kind][action](it.data.id);
  };

  const handleSelectFolder = (folderId: string) => {
    setSelectedLabel(folderId);
    setSelected(null);
    // Drop the term rather than carry it into the new folder. Clear the debounced
    // value too, or it drives the new folder's query for another 350ms.
    setSearchInput('');
    setSearchQuery('');
    // Same reasoning for the advanced filters — and its scope would otherwise
    // silently override the folder the user just picked.
    setFilters(EMPTY_FILTERS);
  };

  // Mark-complete confirmation — shared across the inbox and both detail views
  // so it can appear in-place wherever "Mark complete" is clicked.
  const completeConfirm = (
    <>
      <CompleteConfirmDialog
        open={completeTarget !== null}
        onOpenChange={(open) => { if (!open) setCompleteTarget(null); }}
        onConfirm={confirmComplete}
        description="Confirm you've completed this message. It stays in the inbox with a blue check, visible to everyone."
      />
      {/* The range twin. Its own title and count, because a dialog headed "Mark message
          complete?" over a button about to clear twelve of them is a miscount somebody
          only notices afterwards — and there is no bulk undo. "Up to" because the server
          decides the real number: it can see further back than this view, and it skips
          what is already complete. */}
      <CompleteUntilConfirmDialog
        target={untilTarget}
        onClose={() => setUntilTarget(null)}
        onConfirm={confirmUntil}
        readDescription="This message and everything above it in the conversation will be marked read for everyone."
        completeDescription="This message and everything above it in the conversation will be marked complete, with a blue check everyone can see."
      />
    </>
  );

  // ── Loading / not connected ───────────────────────────────────────────────

  if (accountLoading) {
    return (
      <>
        {ringingBanner}
        <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
          Loading…
        </div>
      </>
    );
  }

  // Nothing connected AND no number: there is genuinely nothing to show, so the
  // full-page panel is still right. With a support number the tab renders calls and
  // texts instead, and the mailbox prompt becomes a banner above the list.
  // WhatsApp counts as "something to show" only once known: while its account query is
  // in flight `hasWhatsApp` is false, and a failed lookup must not wall off the tab.
  const whatsappSettled = whatsappAccount !== undefined || whatsappAccountError;
  if (
    !account &&
    !supportNumber &&
    !hasWhatsApp &&
    !hasSupport &&
    whatsappSettled &&
    !supportQuery.isLoading
  ) {
    return (
      <>
        {ringingBanner}
        <ConnectAccountPanel
          isAdmin={isAdmin}
          connecting={connecting}
          onConnect={(prov, kind) => void handleConnect(prov, kind)}
          companyId={companyId}
        />
      </>
    );
  }

  // ── Detail views ──────────────────────────────────────────────────────────
  // A switch over `selected.kind` rather than a chain of "if (someId)". Each branch
  // is narrowed to its own fields, so it cannot read another kind's.

  if (selected?.kind === 'chat' && account) {
    return (
      <>
        {ringingBanner}
        <ChatThreadView
          companyId={companyId}
          token={token}
          isAdmin={isAdmin}
          account={account}
          provider={provider}
          providerLabels={providerLabels}
          connecting={connecting}
          onConnect={(prov) => void handleConnect(prov)}
          spaceId={selected.spaceId}
          openedChatMsgId={selected.msgId}
          openedChatMsgTime={selected.msgTime}
          inboxRow={chatItems.find((m) => m.id === selected.msgId) ?? null}
          onMarkUntil={(messageId, count, action) =>
            setUntilTarget({
              target: {
                kind: 'chat',
                companyId,
                spaceId: selected.spaceId,
                messageId,
              },
              count,
              action,
            })
          }
          active={active}
          pollEnabled={active && !viewerItem}
          onClose={closeDetail}
          onAnchorChange={(m) =>
            setSelected({
              kind: 'chat',
              // The space cannot change by re-anchoring within it, and the callback
              // only carries the message.
              spaceId: selected.spaceId,
              msgId: m.id,
              msgTime: m.createTime,
            })
          }
          onRequestComplete={setCompleteTarget}
          onUncomplete={uncomplete}
        />
        {completeConfirm}
      </>
    );
  }

  if (selected?.kind === 'email' && account) {
    return (
      <>
        {ringingBanner}
        <EmailThreadView
          companyId={companyId}
          token={token}
          account={account}
          accountAddress={accountAddress}
          provider={provider}
          active={active}
          pollEnabled={active && !viewerItem}
          selectedMsgId={selected.msgId}
          selectedThreadId={selected.threadId ?? restoredThreadId}
          selectedMsgIsRead={selectedMsgIsRead}
          inboxIsCompleted={
            emailItems.find((m) => m.id === selected.msgId)?.isCompleted ?? false
          }
          cloudLabel={cloudLabel}
          onAnchorChange={(msgId) =>
            setSelected({ kind: 'email', msgId, threadId: selected.threadId })
          }
          onClose={closeDetail}
          onRequestComplete={setCompleteTarget}
          onUncomplete={uncomplete}
          onMarkUntil={(messageId, count, action) =>
            setUntilTarget({
              target: {
                kind: 'email',
                companyId,
                threadId: selected.threadId ?? restoredThreadId ?? messageId,
                messageId,
              },
              count,
              action,
            })
          }
        />
        {completeConfirm}
      </>
    );
  }

  if (selected?.kind === 'sms') {
    const row = phoneItems.find((i) => i.id === selected.msgId);
    return (
      <>
        {ringingBanner}
        <SmsThreadView
          companyId={companyId}
          peer={selected.peer}
          anchorMsgId={selected.msgId}
          anchorTime={selected.msgTime}
          // Go to an earlier message, the same way `ChatThreadView` does above. `peer`
          // is carried through because re-anchoring moves WITHIN one conversation — the
          // same reasoning as chat keeping its `spaceId`.
          //
          // ⚠️ `m.at`, not `m.createTime`: a phone item's timestamp field is `at`
          // (`getItemTimestamp`). Copying chat's line verbatim yields `msgTime:
          // undefined`, which breaks the dim boundary rather than the scroll — a thread
          // that looks subtly wrong instead of an error.
          onAnchorChange={(m) =>
            setSelected({
              kind: 'sms',
              peer: selected.peer,
              msgId: m.id,
              msgTime: m.at,
            })
          }
          supportNumber={supportNumber}
          isCompleted={row?.isCompleted ?? false}
          active={active}
          onClose={closeDetail}
          onCall={handleCall}
          callBlockedReason={callBlocked}
          onRequestComplete={setCompleteTarget}
          onUncomplete={uncomplete}
          onMarkUntil={(itemId, count, action) =>
            setUntilTarget({
              target: { kind: 'sms', companyId, peer: selected.peer, itemId },
              count,
              action,
            })
          }
        />
        {completeConfirm}
      </>
    );
  }

  if (selected?.kind === 'whatsapp') {
    const row = whatsappItems.find((i) => i.id === selected.msgId);
    return (
      <>
        {ringingBanner}
        <WhatsAppThreadView
          companyId={companyId}
          token={token}
          peer={selected.peer}
          anchorMsgId={selected.msgId}
          anchorTime={selected.msgTime}
          // As above — also reached by clicking a quoted message inside a bubble.
          onAnchorChange={(m) =>
            setSelected({
              kind: 'whatsapp',
              peer: selected.peer,
              msgId: m.id,
              msgTime: m.at,
            })
          }
          isCompleted={row?.isCompleted ?? false}
          active={active}
          onClose={closeDetail}
          onCall={supportNumber ? handleCall : undefined}
          callBlockedReason={callBlocked}
          onRequestComplete={setCompleteTarget}
          onUncomplete={uncomplete}
          onMarkUntil={(messageId, count, action) =>
            setUntilTarget({
              target: { kind: 'whatsapp', companyId, messageId },
              count,
              action,
            })
          }
        />
        {completeConfirm}
      </>
    );
  }

  if (selected?.kind === 'call') {
    const row = phoneItems.find((i) => i.id === selected.itemId);
    return (
      <>
        {ringingBanner}
        <CallDetailView
          companyId={companyId}
          sid={selected.sid}
          itemId={selected.itemId}
          call={row?.kind === 'call' ? row : null}
          onClose={closeDetail}
          onCall={handleCall}
          callBlockedReason={callBlocked}
          onRequestComplete={setCompleteTarget}
          onUncomplete={uncomplete}
        />
        {completeConfirm}
      </>
    );
  }

  if (selected?.kind === 'support') {
    return (
      <>
        {ringingBanner}
        <SupportThreadView
          companyId={companyId}
          conversationId={selected.conversationId}
          row={supportQuery.data?.find((c) => c.id === selected.conversationId) ?? null}
          onClose={closeDetail}
        />
      </>
    );
  }

  // ── Contacts ──────────────────────────────────────────────────────────────
  // Before every piece of inbox machinery below: the spinner logic, the unified merge
  // and InboxView all describe a list of messages, and none of them has anything to say
  // about an address book. The folder strip comes along inside the panel so there is a
  // way back out.
  if (isContacts) {
    return (
      <>
        {ringingBanner}
        {/* The same `flex flex-col gap-4` column InboxView uses as its root — without it
            this tab's children collapse together, because CompanyDetailPage's own
            wrapper is `display: contents`. */}
        <div className="flex flex-col gap-4">
          {headerBar}
          <InboxNotices
            account={account ?? null}
            provider={provider}
            providerLabels={providerLabels}
            isInboxLike={false}
            chatItemCount={0}
            chatsFailed={false}
            chatNeedsReconnect={false}
            emailNeedsReconnect={false}
            chatStatus={undefined}
            isAdmin={isAdmin}
            onReconnect={() => void handleConnect(provider)}
            onConnect={(prov) => void handleConnect(prov)}
            onRetryChats={() => undefined}
            connecting={connecting}
            connectDismissed={connectDismissed}
            onDismissConnect={() => setConnectDismissed(true)}
          />
          <ContactsPanel
          companyId={companyId}
          account={account ?? null}
          selectedLabel={selectedLabel}
          onSelectFolder={handleSelectFolder}
          unreadCount={unreadCount}
          uncompletedCount={uncompletedCount}
          supportNumber={supportNumber}
          onCall={handleCall}
          callBlockedReason={callBlocked}
          onText={(peer) =>
            // Drop straight into the conversation, the way the SMS composer does after
            // sending. An empty msgId means "no anchor" — the thread opens at its end.
              setSelected({
                kind: 'sms',
                peer,
                msgId: '',
                msgTime: new Date().toISOString(),
              })
            }
          />
        </div>
      </>
    );
  }

  // ── Attachments (the company's bookkeeping files) ─────────────────────────
  // Same position and reasons as Contacts above: it is not a list of messages.
  if (isFiles) {
    return (
      <>
        {ringingBanner}
        <div className="flex flex-col gap-4">
          {headerBar}
          <CompanyFilesPanel
            companyId={companyId}
            account={account ?? null}
            selectedLabel={selectedLabel}
            onSelectFolder={handleSelectFolder}
            unreadCount={unreadCount}
            uncompletedCount={uncompletedCount}
          />
        </div>
      </>
    );
  }

  // ── Inbox / folder view ───────────────────────────────────────────────────

  const chatFirst = chatQuery.data?.pages?.[0];
  const emailFirst = emailQuery.data?.pages?.[0];

  // Mirrors InboxView's own `rows`: the unified list in the inbox, email alone in a folder.
  const loadedRowCount = isInboxLike ? visibleItems.length : emailItems.length;
  const listSpinner = showListSpinner({
    isInboxLike,
    emailLoading: emailQuery.isLoading,
    chatLoading: chatQuery.isLoading,
    // WhatsApp rides the phone flag: both are late-arriving sources the list must merge
    // behind rather than be wiped by.
    // Neither is listed while searching, so neither may hold the spinner up.
    phoneLoading: !searching && (phoneQuery.isLoading || whatsappQuery.isLoading),
    loadedRowCount,
  });

  return (
    <>
      {ringingBanner}
      {headerBar}
      <InboxView
      templateSubmissions={isAdmin ? (templateSubmissionsQuery.data ?? []) : []}
      onDismissTemplate={(id: number) => dismissTemplate.mutate(id)}
      dismissingTemplate={
        dismissTemplate.isPending ? (dismissTemplate.variables ?? null) : null
      }
        companyId={companyId}
        token={token}
        isAdmin={isAdmin}
        account={account ?? null}
        provider={provider}
        providerLabels={providerLabels}
        listRootRef={listRootRef}
        loadMoreRef={loadMoreRef}
        selectedLabel={selectedLabel}
        onSelectFolder={handleSelectFolder}
        searchInput={searchInput}
        onSearchInput={setSearchInput}
        searchPlaceholder={searchPlaceholder}
        filters={filters}
        onFiltersChange={setFilters}
        relevanceOrderWarning={provider === 'MICROSOFT'}
        filter={filter}
        onFilterChange={setFilter}
        isInboxLike={isInboxLike}
        // Whether the inbox is currently narrowed by search/kind.
        isFiltering={filter !== 'all' || searching}
        activeSearch={activeSearch}
        // See `showListSpinner`: the list is only replaced when there is nothing to
        // replace, so a late source (phone especially, gated behind the support-number
        // query) merges in behind the rows instead of wiping them.
        isLoading={listSpinner}
        // Separate from the spinner: while phone has not returned its first page it
        // reports hasNextPage:false, so the sentinel would claim "You're all caught up"
        // with a whole source still in flight.
        phoneLoading={
          isInboxLike &&
          !searching &&
          ((!!supportNumber && phoneQuery.isLoading) || whatsappQuery.isLoading)
        }
        visibleItems={visibleItems}
        emailItems={emailItems}
        emailHasNext={emailHasNext}
        emailFetchingNext={emailFetchingNext}
        anyFetchingNext={anyFetchingNext}
        allExhausted={allExhausted}
        loaderStopped={loaderStopped}
        onLoadOlder={loadOlder}
        emailNeedsReconnect={!!emailFirst?.needsReconnect}
        chatNeedsReconnect={!!chatFirst?.needsReconnect}
        chatStatus={chatFirst?.chatStatus}
        chatsFailed={!!chatQuery.error && !chatFirst}
        chatItemCount={chatItems.length}
        unreadCount={unreadCount}
        uncompletedCount={uncompletedCount}
        newEmailBanner={newEmailBanner}
        onDismissNewEmailBanner={() => setNewEmailBanner(false)}
        stateError={stateError}
        draftError={draftOpenError}
        onDismissDraftError={() => setDraftOpenError(null)}
        onResetStateError={resetStateErrors}
        onConnect={(prov) => void handleConnect(prov)}
        onRetryChats={() => void qc.invalidateQueries({ queryKey: ['gmail-chats', companyId] })}
        onCall={supportNumber ? handleCall : undefined}
        callBlockedReason={callBlocked}
        connecting={connecting}
        connectDismissed={connectDismissed}
        onDismissConnect={() => setConnectDismissed(true)}
        onOpenItem={handleOpenItem}
        onToggleRead={handleToggleRead}
        onToggleComplete={(target, isCompleted) => {
          if (isCompleted) uncomplete(target.kind, target.id);
          else setCompleteTarget(target);
        }}
        onBulk={runBulk}
      />
      {completeConfirm}
    </>
  );
}
