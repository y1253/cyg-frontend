import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EmailSummary, ChatInboxMessage } from '@/api/gmail';
import type { PhoneItem } from '@/api/phone';
import type { WhatsAppItem } from '@/api/whatsapp';
import type { useGmailEmails } from '@/hooks/gmail/useGmailEmails';
import type { useGmailChats } from '@/hooks/gmail/useGmailChats';
import type { usePhoneTimeline } from '@/hooks/phone/usePhoneTimeline';
import type { useWhatsAppTimeline } from '@/hooks/whatsapp/useWhatsAppTimeline';
import type { useSupportConversations } from '@/hooks/ai-support/useSupportConversations';
import { dedupeById } from '../message-utils';
import { clampSources } from './inbox-clamp';
import { freshGuard, guardTripped, nextGuard, type FillGuard } from './fill-guard';
import {
  getItemTimestamp,
  matchesKindFilter,
  supportRowId,
  type KindFilter,
  type SourceKind,
  type UnifiedItem,
} from './types';

type EmailQuery = ReturnType<typeof useGmailEmails>;
type ChatQuery = ReturnType<typeof useGmailChats>;
type PhoneQuery = ReturnType<typeof usePhoneTimeline>;
type WhatsAppQuery = ReturnType<typeof useWhatsAppTimeline>;
type SupportQuery = ReturnType<typeof useSupportConversations>;

/**
 * One independently-paged stream feeding the merged inbox.
 *
 * Built INSIDE this hook rather than taken as a prop. `loadMore` is a `useCallback`
 * over these flags and the IntersectionObserver effect depends on its identity, so an
 * un-memoised array arriving from the caller would give `loadMore` a new identity every
 * render → the observer disconnects and reconnects every render → it fires on connect →
 * runaway paging. Deriving them here keeps the dependency list made of primitives.
 */
interface InboxSource {
  kind: SourceKind;
  items: UnifiedItem[];
  hasNext: boolean;
  fetchingNext: boolean;
  fetchNext: () => void;
  /** A source with nothing connected is skipped entirely rather than pinning. */
  enabled: boolean;
}

/**
 * Merges the independently-paged email, chat and phone streams into one time-ordered
 * inbox, and drives the pagination that keeps it honest.
 *
 * Three separate mechanisms live here, and they are easier to reason about
 * together than apart:
 *  1. the watermark CLAMP, so a half-loaded tail is never shown out of order;
 *  2. the scroll-sentinel observer, which advances whichever source is pinning
 *     the clamp;
 *  3. the badge-driven AUTO-FILL for the filtered folders, which pages to
 *     completion so the list matches the count on the tab.
 *
 * Written over an ARRAY of sources rather than named pairs. Calls and texts share one
 * source because they arrive from one endpoint with one cursor — see `SourceKind`.
 */
export function useUnifiedInbox({
  emailQuery,
  chatQuery,
  phoneQuery,
  phoneEnabled,
  whatsappQuery,
  whatsappEnabled,
  supportQuery,
  isInboxLike,
  isFilteredFolder,
  selectedLabel,
  activeSearch,
  searching,
  filter,
  targetCount,
  detailOpenKey,
}: {
  emailQuery: EmailQuery;
  chatQuery: ChatQuery;
  phoneQuery: PhoneQuery;
  /** False when the company has no support number — hides the source completely. */
  phoneEnabled: boolean;
  whatsappQuery: WhatsAppQuery;
  /**
   * False while an inbox search is active: WhatsApp has no server-side search, so an
   * unsearched source would pad every result list with unrelated messages.
   */
  whatsappEnabled: boolean;
  /** One page; like WhatsApp it is not searched, so it follows `whatsappEnabled`. */
  supportQuery: SupportQuery;
  isInboxLike: boolean;
  /** UNREAD / UNCOMPLETED — the clamp is relaxed and auto-fill runs. */
  isFilteredFolder: boolean;
  selectedLabel: string;
  activeSearch: string | undefined;
  /**
   * A search is on — the text box OR the advanced panel. Results are listed unclamped
   * as they arrive: only searched sources are enabled then, and holding an older match
   * back behind a pinning source is exactly what hid it (queue bug #1).
   */
  searching: boolean;
  filter: KindFilter;
  /** The badge total to page towards in a filtered folder. */
  targetCount: number | undefined;
  /**
   * Identifies the open message/thread. Not used for filtering — it re-arms the
   * scroll observer, whose sentinel node unmounts with the list while a detail view
   * is open and is a different element when the user comes back.
   */
  detailOpenKey: string | null;
}) {
  // Flattened, de-duped items across all loaded pages.
  //
  // MEMOISED on the pages array, which matters for more than the CPU: these used
  // to run in the render body, so each produced a new array identity every
  // render, which is why `sources` below had to key its deps on `.length`. That
  // was a latent bug — a poll returning the same ids with a flipped `isRead`
  // changed no length and so rebuilt nothing. Stable identities let `sources`
  // depend on the arrays themselves, which is both cheaper and correct.
  const emailPages = emailQuery.data?.pages;
  const chatPages = chatQuery.data?.pages;
  const phonePages = phoneQuery.data?.pages;
  const whatsappPages = whatsappQuery.data?.pages;

  const emailItems: EmailSummary[] = useMemo(
    () => dedupeById((emailPages ?? []).flatMap((p) => p.messages)),
    [emailPages],
  );
  const chatItems: ChatInboxMessage[] = useMemo(
    () => dedupeById((chatPages ?? []).flatMap((p) => p.messages)),
    [chatPages],
  );
  const phoneItems: PhoneItem[] = useMemo(
    () => dedupeById((phonePages ?? []).flatMap((p) => p.items)),
    [phonePages],
  );
  const whatsappItems: WhatsAppItem[] = useMemo(
    () => dedupeById((whatsappPages ?? []).flatMap((p) => p.items)),
    [whatsappPages],
  );

  const supportRows = supportQuery.data;
  const supportItems: UnifiedItem[] = useMemo(
    () =>
      (supportRows ?? []).map((c) => ({
        kind: 'support',
        data: {
          ...c,
          id: supportRowId(c.id),
          conversationId: c.id,
          isRead: true,
          isCompleted: true,
        },
      })),
    [supportRows],
  );

  const emailHasNext = emailQuery.hasNextPage;
  const emailFetchingNext = emailQuery.isFetchingNextPage;
  const chatHasNext = chatQuery.hasNextPage;
  const chatFetchingNext = chatQuery.isFetchingNextPage;
  const phoneHasNext = phoneEnabled && phoneQuery.hasNextPage;
  const phoneFetchingNext = phoneQuery.isFetchingNextPage;
  const whatsappHasNext = whatsappEnabled && whatsappQuery.hasNextPage;
  const whatsappFetchingNext = whatsappQuery.isFetchingNextPage;

  const loadMoreRef = useRef<HTMLDivElement>(null);

  // ORDER IS LOAD-BEARING. The clamp's tie-break keeps the FIRST maximum, so email
  // first reproduces the original `emailTail >= chatTail ? 'email' : 'chat'` exactly,
  // and `loadMore`'s fallback walks the array in this order — which is what preserved
  // "walk email, then chat" when neither pins the list.
  const sources: InboxSource[] = useMemo(
    () => [
      {
        kind: 'email',
        items: emailItems.map((data) => ({ kind: 'email', data })),
        hasNext: emailHasNext,
        fetchingNext: emailFetchingNext,
        fetchNext: () => void emailQuery.fetchNextPage(),
        enabled: true,
      },
      {
        kind: 'chat',
        items: chatItems.map((data) => ({ kind: 'chat', data })),
        hasNext: chatHasNext,
        fetchingNext: chatFetchingNext,
        fetchNext: () => void chatQuery.fetchNextPage(),
        enabled: true,
      },
      {
        kind: 'phone',
        items: phoneItems.map((data) =>
          data.kind === 'call'
            ? ({ kind: 'call', data } as UnifiedItem)
            : ({ kind: 'sms', data } as UnifiedItem),
        ),
        hasNext: phoneHasNext,
        fetchingNext: phoneFetchingNext,
        fetchNext: () => void phoneQuery.fetchNextPage(),
        enabled: phoneEnabled,
      },
      // LAST, so the existing sources keep their tie-break order unchanged.
      {
        kind: 'whatsapp',
        items: whatsappEnabled
          ? whatsappItems.map((data) => ({ kind: 'whatsapp', data }) as UnifiedItem)
          : [],
        hasNext: whatsappHasNext,
        fetchingNext: whatsappFetchingNext,
        fetchNext: () => void whatsappQuery.fetchNextPage(),
        enabled: whatsappEnabled,
      },
      {
        kind: 'support',
        items: whatsappEnabled ? supportItems : [],
        hasNext: false,
        fetchingNext: false,
        fetchNext: () => undefined,
        enabled: whatsappEnabled,
      },
    ],
    // The item arrays are memoised above, so these are stable identities that
    // change exactly when the CONTENT changes — no longer `.length`, which could
    // not see a same-length page whose read state had flipped.
    //
    // No eslint-disable here any more, and that is the proof the change was real:
    // the list this hook needs is now the list exhaustive-deps agrees with.
    [
      emailItems, chatItems, phoneItems, whatsappItems, supportItems,
      emailHasNext, chatHasNext, phoneHasNext, whatsappHasNext,
      emailFetchingNext, chatFetchingNext, phoneFetchingNext, whatsappFetchingNext,
      phoneEnabled, whatsappEnabled, emailQuery, chatQuery, phoneQuery, whatsappQuery,
    ],
  );

  // Build unified sorted list for INBOX, newest first. Because the sources page
  // independently, the visible tail is clamped to a watermark — see `inbox-clamp.ts`,
  // which owns the rule and is shared with the internal workspace inbox.
  const { visible: unifiedItems, hiddenCount, clampSource } = useMemo(() => {
    if (!isInboxLike)
      return { visible: [] as UnifiedItem[], hiddenCount: 0, clampSource: null as SourceKind | null };

    // Filtered folders (UNREAD/UNCOMPLETED) intend to show EVERY matching row so the
    // list backs up the badge, so skip the clamp — it would hide already-loaded matches
    // older than the oldest-loaded chat. Chat matches are all on page 1, so showing the
    // full merged set can't drop a badge-counted item. Plain INBOX keeps the clamp.
    //
    // Expressed as "no source can pin" rather than a second code path, so the sort and
    // the de-duplication of concerns stay in one place.
    const forClamp = isFilteredFolder || searching
      ? sources.map((s) => ({ ...s, hasNext: false }))
      : sources;
    return clampSources(forClamp, getItemTimestamp);
  }, [isInboxLike, isFilteredFolder, searching, sources]);

  // Advance the PINNING source only (advancing another loads pages that stay
  // clamped out of view). Each successful page strictly lowers the cutoff, so the
  // list provably grows and the observer loop below terminates.
  const loadMore = useCallback(() => {
    const advance = (s: InboxSource | undefined): boolean => {
      if (!s?.enabled || !s.hasNext || s.fetchingNext) return false;
      s.fetchNext();
      return true;
    };
    if (!isInboxLike) {
      // The email-only folders (Sent/Spam/Trash) page email and nothing else.
      advance(sources.find((s) => s.kind === 'email'));
      return;
    }
    if (advance(sources.find((s) => s.kind === clampSource))) return;
    // Nothing pins the list, or the pinning source is mid-flight: walk the rest in
    // array order (email first, as before).
    for (const s of sources) if (advance(s)) return;
  }, [isInboxLike, clampSource, sources]);

  // Runaway guard for the auto-fill loop — see `fill-guard.ts`. Reset once the clamp
  // is fully released, on a folder / search change, and whenever the sentinel leaves
  // the view (the next scroll is a new burst). `loaderStopped` mirrors a tripped
  // guard into state so the footer can offer "Load older messages".
  //
  // The stopped flag is keyed by the folder + search it tripped in, so a change of
  // either hides the button by derivation instead of a setState inside an effect.
  const fillGuard = useRef<FillGuard>(freshGuard());
  const guardKey = `${selectedLabel}|${searching ? 1 : 0}|${activeSearch ?? ''}`;
  const [stoppedKey, setStoppedKey] = useState<string | null>(null);
  const resetGuard = useCallback(() => {
    fillGuard.current = freshGuard();
    setStoppedKey(null);
  }, []);
  useEffect(() => {
    if (hiddenCount === 0) fillGuard.current = freshGuard();
  }, [hiddenCount]);
  useEffect(() => {
    fillGuard.current = freshGuard();
  }, [guardKey]);
  const loaderStopped = stoppedKey === guardKey;

  // PAGES summed across EVERY source, not rows: a searched chat page can match nothing
  // and still move its cursor on — counting rows made that a "stall" and stopped the
  // scroll for good. Leave a source out and the pages that only advance it look like
  // stalls too.
  const loadedPages =
    (emailPages?.length ?? 0) +
    (chatPages?.length ?? 0) +
    (phoneEnabled ? (phonePages?.length ?? 0) : 0) +
    (whatsappEnabled ? (whatsappPages?.length ?? 0) : 0);
  const anyFetchingNext = sources.some((s) => s.enabled && s.fetchingNext);
  const allExhausted = !sources.some((s) => s.enabled && s.hasNext);

  // A single string over every source's paging flags. The observer effect below is
  // eslint-disabled for exhaustive-deps, so a per-source flag list would silently go
  // stale the next time a source is added — leaving the observer holding an old
  // `loadMore` that pages the wrong stream forever.
  const flagKey = sources
    .map((s) => `${s.kind}:${s.enabled}:${s.hasNext}:${s.fetchingNext}`)
    .join('|');

  // Infinite scroll: when the bottom sentinel nears the scroll container, load the
  // next (older) page of the pinning source. `rootMargin` prefetches slightly early.
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const root = el.closest('.overflow-y-auto') as HTMLElement | null;
    const obs = new IntersectionObserver(
      ([entry]) => {
        const { guard, load } = nextGuard(fillGuard.current, {
          intersecting: entry.isIntersecting,
          loadedPages,
          busy: anyFetchingNext,
        });
        fillGuard.current = guard;
        setStoppedKey(guardTripped(guard) ? guardKey : null);
        if (load) loadMore();
      },
      { root, rootMargin: '400px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
    // No eslint-disable here any more, and that is the point: this effect used to
    // suppress exhaustive-deps and name each source's two paging flags by hand, so
    // adding a source silently left it holding a stale `loadMore` that paged the
    // wrong stream forever. `flagKey` and `loadedTotal` fold every source into two
    // primitives, so the list is complete and stays complete.
  }, [
    isInboxLike, selectedLabel, detailOpenKey, loadMore, flagKey, loadedPages,
    anyFetchingNext, guardKey,
  ]);

  // The footer's "Load older messages": a fresh burst started by hand.
  const loadOlder = useCallback(() => {
    resetGuard();
    loadMore();
  }, [resetGuard, loadMore]);

  // Apply the kind/state filter dropdown over the merged inbox. Search itself is
  // already applied server-side (Gmail `q` for email, text match for chat) — phone has
  // no server-side search at all, which the caller handles by not passing it one.
  // Memoised: this is a prop into InboxView, so a fresh array identity every
  // render defeats anything downstream that tries to skip work.
  const visibleItems = useMemo(
    () =>
      unifiedItems.filter((it) => {
        // Not `it.kind !== filter`: 'voicemail' is a pseudo-kind whose rows are
        // still `kind: 'call'`. See matchesKindFilter.
        if (!matchesKindFilter(it, filter)) return false;
        // Tab-forced state filter: UNCOMPLETED hides completed, UNREAD hides read.
        if (selectedLabel === 'UNCOMPLETED' && it.data.isCompleted) return false;
        if (selectedLabel === 'UNREAD' && it.data.isRead) return false;
        return true;
      }),
    [unifiedItems, filter, selectedLabel],
  );

  // Filtered folders show EVERY matching row so the list backs up the badge count.
  // Count matches across the whole loaded set (ignore the kind dropdown — the badge
  // counts every channel regardless) and auto-load pages until we reach the total.
  const matchedCount = useMemo(
    () =>
      unifiedItems.filter((it) =>
        selectedLabel === 'UNREAD'
          ? !it.data.isRead
          : selectedLabel === 'UNCOMPLETED'
            ? !it.data.isCompleted
            : false,
      ).length,
    [unifiedItems, selectedLabel],
  );

  // Drive pagination to completion so the user never has to scroll to make the list
  // match the badge. Runs only in a filtered folder with no active search (the badge
  // counts the whole folder, not the search subset, so it isn't a valid stop target).
  // Own runaway guard (mirrors fillGuard): stop on target met, sources exhausted,
  // matches stalled for 2 rounds, or a hard page cap. Reset on folder/search change.
  const autoFillGuard = useRef({ fetches: 0, lastMatched: -1, stalls: 0 });
  useEffect(() => {
    autoFillGuard.current = { fetches: 0, lastMatched: -1, stalls: 0 };
  }, [selectedLabel, searching]);
  useEffect(() => {
    if (!isFilteredFolder || searching) return;
    if (targetCount == null || matchedCount >= targetCount) return;
    if (anyFetchingNext) return; // wait for the in-flight page
    if (allExhausted) return;
    const g = autoFillGuard.current;
    // Only settled rounds reach here, so an unchanged count means the last page
    // yielded no new matches — two such rounds and we stop (badge may over-count).
    if (matchedCount === g.lastMatched) g.stalls++;
    else {
      g.lastMatched = matchedCount;
      g.stalls = 0;
    }
    if (g.stalls >= 2) return;
    if (g.fetches >= 20) return; // hard page cap
    g.fetches++;
    // Prioritise email (the diverging source); fall through to the rest in order.
    for (const s of sources) {
      if (s.enabled && s.hasNext && !s.fetchingNext) {
        s.fetchNext();
        return;
      }
    }
  }, [
    isFilteredFolder,
    searching,
    targetCount,
    matchedCount,
    anyFetchingNext,
    allExhausted,
    sources,
  ]);

  return {
    emailItems,
    chatItems,
    phoneItems,
    whatsappItems,
    visibleItems,
    loadMoreRef,
    emailHasNext,
    emailFetchingNext,
    anyFetchingNext,
    allExhausted,
    // A guard that stopped with older pages left — the footer offers the button.
    loaderStopped: loaderStopped && !allExhausted && !anyFetchingNext,
    loadOlder,
  };
}
