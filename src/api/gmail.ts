import { fetchWithAuth } from './client';

const API = '/api';

// A company has ONE mailbox: Gmail (Google), Outlook (Microsoft) or — step8 (2026-12-15) —
// DOMAIN, an address on our own domain (abc@email.cygfinance.com, SendGrid, email only).
export type EmailProvider = 'GOOGLE' | 'MICROSOFT' | 'DOMAIN';

// companyId → its connected provider, learned when the account is fetched. Lets
// every request below route to `/api/gmail/*` or `/api/microsoft/*` from just the
// companyId, so no call site needs to thread the provider through. Stale/absent
// entries harmlessly default to Google (no requests fire while disconnected).
const providerByCompany = new Map<number, EmailProvider>();

export function setCompanyProvider(companyId: number, provider: EmailProvider): void {
  providerByCompany.set(companyId, provider);
}

// Forget a company's provider (on disconnect) so a later reconnect under a
// different provider routes to the right base instead of the stale one.
export function clearCompanyProvider(companyId: number): void {
  providerByCompany.delete(companyId);
}

// The per-company API base. 'MICROSOFT' → Graph-backed routes; anything else → Gmail.
// Exported so other per-company API modules (drafts.ts) route to the same provider
// without each re-deriving it — there is one provider map and it lives here.
export function base(companyId: number): string {
  const p = providerByCompany.get(companyId);
  if (p === 'MICROSOFT') return `${API}/microsoft`;
  if (p === 'DOMAIN') return `${API}/domain-mail`;
  return `${API}/gmail`;
}

/** The domain a CYG mailbox address ends with (the server's DOMAIN_MAIL_DOMAIN). */
export const CYG_MAIL_DOMAIN = 'email.cygfinance.com';

/**
 * step8 (2026-12-15), ADMIN: gives the company `<localPart>@email.cygfinance.com` (replaces a
 * connected Gmail / Outlook). Throws the server's own sentence (taken / reserved / invalid).
 */
export async function assignDomainMailbox(
  token: string,
  companyId: number,
  body: { localPart: string; displayName?: string },
): Promise<GmailAccount> {
  const res = await fetchWithAuth(
    token,
    `${API}/domain-mail/companies/${companyId}/mailbox`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) {
    let msg = 'Could not save the address';
    try {
      const j = (await res.json()) as { message?: string | string[] };
      if (j.message) msg = Array.isArray(j.message) ? j.message.join(' ') : j.message;
    } catch {
      /* not JSON */
    }
    throw new Error(msg);
  }
  const account = (await res.json()) as GmailAccount;
  setCompanyProvider(companyId, 'DOMAIN');
  return account;
}

// The auth-url/connect base for a provider not yet connected (chooser buttons).
function connectBase(provider: EmailProvider): string {
  return provider === 'MICROSOFT' ? `${API}/microsoft` : `${API}/gmail`;
}

export interface GmailAccount {
  // Which provider this account belongs to — drives the API base + UI labels.
  provider?: EmailProvider;
  // Canonical connected address. `gmailAddress` is kept as an alias so existing
  // references keep working; both hold the same value.
  emailAddress?: string;
  gmailAddress: string;
  connectedAt: string;
  // Whether the Chat/Teams send scope was granted on the last connect. When false,
  // chat replies will fail no matter how often the account is reconnected.
  hasChatScope?: boolean;
  // Default CYG signature HTML, seeded into the compose/reply editor so it's
  // visible + editable before sending (the server no longer appends it).
  signatureHtml?: string;
}

// A past recipient/sender for Gmail-style recipient autocomplete.
export interface GmailContact {
  email: string;
  name: string;
}

export interface EmailSummary {
  id: string;
  // Conversation id (Gmail threadId / Outlook conversationId). Used to open the
  // whole conversation thread when the row is clicked.
  threadId: string;
  subject: string;
  from: string;
  /** Recipients. Populated for DRAFTS rows only — a draft's `from` is always the
   *  mailbox itself, so the recipient is what tells one draft row from another. */
  to?: string;
  date: string;
  snippet: string;
  isRead: boolean;
  isCompleted?: boolean;
  // True when this message has been forwarded from within the app (shared per
  // company) — drives the inbox "forwarded" marker.
  isForwarded?: boolean;
  // Real (non-inline) file attachments, surfaced on the list row as chips.
  attachments?: EmailAttachment[];
}

// An attachment on an email. Bytes are fetched on demand from the download
// endpoint using `attachmentId`.
export interface EmailAttachment {
  filename: string;
  mimeType: string;
  size: number;
  attachmentId: string;
  // Content-ID (brackets stripped) — matches inline `cid:` refs in the HTML body.
  contentId: string | null;
  // Inline images (shown in the body) are hidden from the attachment strip.
  isInline: boolean;
}

export interface EmailDetail extends EmailSummary {
  to: string;
  // Comma-joined `Name <email>` list, same shape as `to`; empty when nobody was
  // copied. Optional so a payload cached before the server started sending it
  // still renders. No `bcc`: neither provider returns one on received mail.
  cc?: string;
  // step8 (#11): the Reply-To header ('' / absent = none) — a reply goes there.
  replyTo?: string;
  threadId: string;
  messageId: string;
  // RFC 5322 References chain. Sent back with a reply so the recipient's client
  // keeps it in the same conversation. Google only — Graph writes its own.
  references?: string;
  bodyHtml: string | null;
  bodyText: string | null;
  attachments: EmailAttachment[];
  // Full forward history, oldest first — one entry per time this message was
  // forwarded from within the app. `to` is the recipient(s); `at` is an ISO
  // timestamp. `messageId` is the id of the sent forward (null for legacy rows) —
  // used to open the full forwarded message. Legacy forwards recorded before
  // recipients were stored have an empty `to`.
  forwards?: { to: string; at: string; messageId?: string | null }[];
}

// A full email conversation, oldest → newest — one EmailDetail per message.
export interface EmailThreadResult {
  messages: EmailDetail[];
  needsReconnect?: boolean;
}

export interface EmailListResult {
  messages: EmailSummary[];
  nextPageToken: string | null;
  // Set when the mailbox could not be read because the account's token/grant was
  // rejected (401/403). The client shows a "reconnect" banner instead of a blank
  // "Inbox is empty".
  needsReconnect?: boolean;
}

// An attachment on a Chat message. Uploaded files stream via `resourceName`;
// Drive-hosted files expose only `driveFileId` (opened via a Drive link).
export interface ChatAttachment {
  name: string;
  contentName: string;
  contentType: string;
  resourceName: string | null;
  driveFileId: string | null;
  thumbnailUri: string | null;
  downloadUri: string | null;
  source: string | null;
}

export interface ChatMessage {
  id: string;
  spaceId: string;
  spaceName: string;
  spaceType: string;
  sender: string;
  text: string;
  createTime: string;
  // Needed to natively quote this message (quotedMessageMetadata).
  lastUpdateTime: string;
  // Resource name of the message THIS message quotes, if any (else null).
  quotedMessageName?: string | null;
  isOwn?: boolean;
  attachments?: ChatAttachment[];
}

// One incoming chat message for the inbox list (chats behave like emails).
export interface ChatInboxMessage {
  id: string;
  spaceId: string;
  spaceName: string;
  spaceType: string;
  sender: string;
  text: string;
  createTime: string;
  lastUpdateTime: string;
  quotedMessageName?: string | null;
  isRead: boolean;
  isCompleted?: boolean;
  hasAttachments?: boolean;
}

export interface ChatListResult {
  messages: ChatInboxMessage[];
  needsReconnect?: boolean;
  chatStatus?: 'ok' | 'needs_reconnect' | 'no_spaces' | 'error' | 'chat_disabled' | 'app_not_configured' | 'no_license';
  // Set only when chats load fine but at least one sender in the returned rows actually
  // shows "Unknown". 'scopes' = the grant lacks the People scopes → reconnect;
  // 'api_disabled' = People API off in the Google Cloud project; 'undisclosed' = People
  // answered but won't name these people (external non-contacts, or a personal @gmail.com
  // with no domain directory) — nothing the user can do.
  senderNamesUnavailable?: 'scopes' | 'api_disabled' | 'undisclosed' | null;
  // Infinite-scroll cursor: opaque per-space pageToken map for the next (older)
  // page. `hasMore` is false when every space is exhausted.
  nextCursor?: string | null;
  hasMore?: boolean;
}

export interface ChatThreadResult {
  messages: ChatMessage[];
  nextPageToken: string | null;
  spaceName?: string;
  spaceType?: string;
  needsReconnect?: boolean;
}

export async function fetchAuthUrl(
  token: string,
  companyId: number,
  provider: EmailProvider = 'GOOGLE',
  // Microsoft only: 'personal' connects a free/personal Outlook account (email
  // only, no Teams); 'work' (default) requests full scopes incl. Teams.
  kind: 'work' | 'personal' = 'work',
): Promise<{ authUrl: string }> {
  const kindParam =
    provider === 'MICROSOFT' && kind === 'personal' ? '&kind=personal' : '';
  const res = await fetchWithAuth(
    token,
    `${connectBase(provider)}/auth-url?companyId=${companyId}${kindParam}`,
  );
  if (!res.ok) throw new Error('Failed to get auth URL');
  return res.json() as Promise<{ authUrl: string }>;
}

// Fetch the company's connected account regardless of provider (unified endpoint).
// Records the provider so every other request routes to the right base.
export async function fetchGmailAccount(
  token: string,
  companyId: number,
): Promise<GmailAccount | null> {
  const res = await fetchWithAuth(
    token,
    `${API}/communications/companies/${companyId}/account`,
  );
  // "Not connected" reaches us in two shapes. The unified endpoint answers with
  // `null`, which Nest sends as a 200 carrying a ZERO-LENGTH body — `res.json()`
  // throws SyntaxError on that, and the throw used to cost a 7s React Query retry
  // chain with the whole tab stuck on its spinner. The older per-provider routes
  // 404 instead. Both mean the same thing: no account.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to fetch account');
  const raw = (await res.text()).trim();
  if (!raw || raw === 'null') return null;
  const account = JSON.parse(raw) as GmailAccount | null;
  if (account?.provider) setCompanyProvider(companyId, account.provider);
  return account;
}

export async function fetchGmailContacts(
  token: string,
  companyId: number,
): Promise<GmailContact[]> {
  const res = await fetchWithAuth(token, `${base(companyId)}/companies/${companyId}/contacts`);
  if (!res.ok) throw new Error('Failed to fetch contacts');
  return res.json() as Promise<GmailContact[]>;
}

export async function fetchEmails(
  token: string,
  companyId: number,
  pageToken?: string,
  labelId?: string,
  q?: string,
  /**
   * Advanced-search fields, from `filterParams`. Sent structured rather than as a
   * query string because Gmail and Graph speak different query languages — the
   * server compiles them per provider.
   */
  filters?: Record<string, string>,
): Promise<EmailListResult> {
  const params = new URLSearchParams();
  if (pageToken) params.set('pageToken', pageToken);
  if (labelId) params.set('labelIds', labelId);
  if (q) params.set('q', q);
  for (const [key, value] of Object.entries(filters ?? {})) params.set(key, value);
  const res = await fetchWithAuth(
    token,
    `${base(companyId)}/companies/${companyId}/emails?${params.toString()}`,
  );
  if (!res.ok) throw new Error('Failed to fetch emails');
  return res.json() as Promise<EmailListResult>;
}

export async function fetchEmail(
  token: string,
  companyId: number,
  messageId: string,
  // Ask the provider to resolve an immutable id (Outlook sent-forward ids). Gmail
  // ignores it. Needed so a stored sent-forward id resolves.
  immutable = false,
): Promise<EmailDetail> {
  const qs = immutable ? '?immutable=1' : '';
  const res = await fetchWithAuth(
    token,
    `${base(companyId)}/companies/${companyId}/emails/${messageId}${qs}`,
  );
  if (!res.ok) throw new Error('Failed to fetch email');
  return res.json() as Promise<EmailDetail>;
}

export async function fetchEmailThread(
  token: string,
  companyId: number,
  threadId: string,
): Promise<EmailThreadResult> {
  const params = new URLSearchParams({ threadId });
  const res = await fetchWithAuth(
    token,
    `${base(companyId)}/companies/${companyId}/email-thread?${params.toString()}`,
  );
  if (!res.ok) throw new Error('Failed to fetch email thread');
  return res.json() as Promise<EmailThreadResult>;
}

export async function fetchChats(
  token: string,
  companyId: number,
  cursor?: string,
  q?: string,
): Promise<ChatListResult> {
  const params = new URLSearchParams();
  if (cursor) params.set('cursor', cursor);
  if (q) params.set('q', q);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await fetchWithAuth(token, `${base(companyId)}/companies/${companyId}/chats${qs}`);
  if (!res.ok) throw new Error('Failed to fetch chats');
  return res.json() as Promise<ChatListResult>;
}

export async function fetchChatThread(
  token: string,
  companyId: number,
  spaceId: string,
  pageToken?: string,
): Promise<ChatThreadResult> {
  const params = new URLSearchParams({ spaceId });
  if (pageToken) params.set('pageToken', pageToken);
  const res = await fetchWithAuth(
    token,
    `${base(companyId)}/companies/${companyId}/chat-thread?${params.toString()}`,
  );
  if (!res.ok) throw new Error('Failed to fetch chat thread');
  return res.json() as Promise<ChatThreadResult>;
}

/**
 * Fire a state-changing PATCH and surface failures.
 *
 * These calls used to `await fetchWithAuth(...)` and ignore the result, so a 4xx or
 * 5xx resolved as success: the optimistic cache update in the calling hook stood,
 * `onError` never fired, and the change silently reverted on the next refetch. That
 * is what made "mark complete, refresh, it's uncompleted again" look like a
 * persistence bug rather than a failed request.
 */
async function patchState(
  token: string,
  url: string,
  body?: Record<string, unknown>,
): Promise<void> {
  const res = await fetchWithAuth(token, url, {
    method: 'PATCH',
    ...(body && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (res.ok) return;
  let detail = '';
  try {
    const parsed = (await res.json()) as { message?: string | string[] };
    detail = Array.isArray(parsed.message)
      ? parsed.message.join(', ')
      : (parsed.message ?? '');
  } catch {
    // non-JSON error body — fall back to the status code
  }
  throw new Error(detail || `Request failed (${res.status})`);
}

// Outlook message ids are long and, unlike Gmail's hex ids, can carry characters
// that are not safe raw in a path segment — encode before interpolating. (Chat ids
// contain "/" outright, which is why those take the id in the body instead.)
const emailStateUrl = (companyId: number, messageId: string, action: string) =>
  `${base(companyId)}/companies/${companyId}/emails/${encodeURIComponent(messageId)}/${action}`;

export async function markChatRead(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, `${base(companyId)}/companies/${companyId}/chats/read`, { messageId });
}

export async function markChatUnread(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, `${base(companyId)}/companies/${companyId}/chats/unread`, { messageId });
}

export async function markEmailRead(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, emailStateUrl(companyId, messageId, 'read'));
}

export async function markEmailUnread(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, emailStateUrl(companyId, messageId, 'unread'));
}

// Mark complete / uncomplete — shared per-message state for the Communications
// inbox (email + chat). Chat ids contain "/", so they go in the body; email ids
// go in the path (mirrors read/unread).
export async function markChatComplete(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, `${base(companyId)}/companies/${companyId}/chats/complete`, { messageId });
}

export async function markChatUncomplete(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, `${base(companyId)}/companies/${companyId}/chats/uncomplete`, { messageId });
}

export async function markEmailComplete(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, emailStateUrl(companyId, messageId, 'complete'));
}

export async function markEmailUncomplete(
  token: string,
  companyId: number,
  messageId: string,
): Promise<void> {
  await patchState(token, emailStateUrl(companyId, messageId, 'uncomplete'));
}

export async function fetchUnreadCount(
  token: string,
  companyId: number,
): Promise<{ count: number }> {
  const res = await fetchWithAuth(token, `${base(companyId)}/companies/${companyId}/unread-count`);
  if (!res.ok) throw new Error('Failed to fetch unread count');
  return res.json() as Promise<{ count: number }>;
}

export async function fetchUncompletedCount(
  token: string,
  companyId: number,
): Promise<{ count: number }> {
  const res = await fetchWithAuth(token, `${base(companyId)}/companies/${companyId}/uncompleted-count`);
  if (!res.ok) throw new Error('Failed to fetch uncompleted count');
  return res.json() as Promise<{ count: number }>;
}

/**
 * One row in the notification bell's unread feed.
 *
 * Mirrors `server/src/communications/unread-feed.types.ts`. Discriminated on
 * `(scope, kind)`, and each variant carries exactly the fields needed to rebuild a
 * `Selection` so clicking a row opens the message itself, not just the company.
 *
 * `scope` keeps the internal workspace's two kinds out of `ItemKind`, which is a closed
 * `Record`-typed set for a client company's four channels.
 */
export interface UnreadFeedItemBase {
  /** Stable row id. Also the key the read-dismissal store hides a row by. */
  id: string;
  companyId: number;
  /** Carried by the server: the companies cache has no refetch interval. */
  companyName: string;
  from: string;
  title: string;
  snippet: string;
  /** ISO. */
  at: string;
}

export type UnreadFeedItem =
  | (UnreadFeedItemBase & {
      scope: 'company';
      kind: 'email';
      msgId: string;
      threadId: string | null;
    })
  | (UnreadFeedItemBase & {
      scope: 'company';
      kind: 'chat';
      spaceId: string;
      msgId: string;
      msgTime: string;
    })
  | (UnreadFeedItemBase & {
      scope: 'company';
      kind: 'sms';
      peer: string;
      msgId: string;
      msgTime: string;
    })
  | (UnreadFeedItemBase & {
      scope: 'company';
      kind: 'whatsapp';
      /** Digits only — a WhatsApp id. */
      peer: string;
      /** `wa:{id}`. */
      msgId: string;
      msgTime: string;
    })
  | (UnreadFeedItemBase & {
      scope: 'company';
      kind: 'call';
      /** `sid` is SignalWire's key; `itemId` is the READ-STATE key. Not interchangeable. */
      sid: string;
      itemId: string;
      /**
       * The E.164 number the row's Return call button dials, or null when the caller
       * cannot be dialled back. NOT `from`, which is a display label and is usually a
       * person's name.
       */
      peer: string | null;
      isVoicemail: boolean;
      /**
       * Unread + inbound + unanswered, decided server-side by `isUnreadMissedCall` —
       * the same predicate the `missedCalls` / `missedCallsOwn` numbers are summed
       * from. The row carries no `outcome` or `direction`, so this is the ONLY honest
       * way to filter for a missed call here; `title` is a display string.
       */
      isMissed: boolean;
    })
  | (UnreadFeedItemBase & {
      scope: 'internal';
      kind: 'message';
      messageId: number;
      threadId: number;
    })
  | (UnreadFeedItemBase & {
      scope: 'internal';
      kind: 'call';
      sid: string;
      /** Who to ring back — a USER id, since a staff call has no number in its path. */
      peerUserId: number;
      /** The staff-call twin of the field above. */
      isMissed: boolean;
    });

/**
 * What `GET /communications/inbox-summary` returns — both cross-company surfaces in one
 * request, so they cost one poll and one sweep rather than two.
 *
 * ⚠️ The two halves have DIFFERENT scopes, deliberately. `uncompleted` is global (the
 * dashboard badges every company it lists); `unread` covers only companies assigned to
 * the caller (the bell must only raise their own work).
 */
export interface InboxSummary {
  /** Companies with nothing connected are ABSENT — absent means unknown, not zero. */
  uncompleted: Record<string, number>;
  /**
   * Unread missed calls (voicemails included) per company — GLOBAL, like `uncompleted`,
   * and absent means unknown in the same way.
   */
  missedCalls: Record<string, number>;
  /** The same, summed over the caller's OWN companies — the browser tab badge. */
  missedCallsOwn: number;
  unread: UnreadFeedItem[];
  /** A cap was hit, so the badge reads "50+" rather than a precise total. */
  truncated: boolean;
  /** Swept and failed. Reported so the panel never implies a clean inbox it can't prove. */
  failed: { companyId: number; companyName: string }[];
}

export async function fetchInboxSummary(token: string): Promise<InboxSummary> {
  const res = await fetchWithAuth(token, `${API}/communications/inbox-summary`);
  if (!res.ok) throw new Error('Failed to fetch inbox summary');
  return res.json() as Promise<InboxSummary>;
}

export async function sendEmail(
  token: string,
  companyId: number,
  data: {
    to: string;
    subject: string;
    body: string;
    bodyHtml?: string;
    cc?: string;
    bcc?: string;
    inReplyTo?: string;
    // References chain of the message being replied to — echoed back so long
    // conversations don't fragment at the recipient's end.
    references?: string;
    threadId?: string;
    forwardedFrom?: string;
    // How much of the conversation is quoted in `bodyHtml`. Only Outlook acts on
    // it: 'thread' tells the server to skip Graph's createForward, which would
    // otherwise quote the newest message a second time.
    forwardScope?: 'message' | 'thread';
    // Provider resource id of the message being replied to. Gmail threads via
    // inReplyTo/threadId and ignores this; Outlook needs it to call createReply,
    // which is the only way Graph will emit In-Reply-To/References.
    replyToMessageId?: string;
    files?: File[];
    /** Fraction 0–1 of the attachment bytes uploaded so far. */
    onProgress?: (fraction: number) => void;
  },
): Promise<void> {
  // Sent as multipart/form-data so file attachments ride along. No explicit
  // Content-Type header — the browser sets the multipart boundary itself.
  const form = new FormData();
  form.set('to', data.to);
  form.set('subject', data.subject);
  form.set('body', data.body);
  if (data.bodyHtml) form.set('bodyHtml', data.bodyHtml);
  if (data.cc) form.set('cc', data.cc);
  if (data.bcc) form.set('bcc', data.bcc);
  if (data.inReplyTo) form.set('inReplyTo', data.inReplyTo);
  if (data.references) form.set('references', data.references);
  if (data.threadId) form.set('threadId', data.threadId);
  if (data.forwardedFrom) form.set('forwardedFrom', data.forwardedFrom);
  if (data.forwardScope) form.set('forwardScope', data.forwardScope);
  if (data.replyToMessageId) form.set('replyToMessageId', data.replyToMessageId);
  for (const file of data.files ?? []) form.append('attachments', file);

  const url = `${base(companyId)}/companies/${companyId}/send`;

  // XHR rather than fetch: attachments run to 250 MB each, and fetch still has no
  // upload-progress event. Everything else (auth header, JSON error shape) is
  // kept identical to `fetchWithAuth` so callers can't tell the difference.
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    if (data.onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0) {
          data.onProgress?.(e.loaded / e.total);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      let message = 'Failed to send email';
      try {
        const body = JSON.parse(xhr.responseText) as { message?: string };
        if (body.message) message = body.message;
      } catch {
        // non-JSON error body (e.g. a proxy's 413 page)
      }
      if (xhr.status === 413) {
        message = 'The attachments were too large for the server to accept.';
      }
      // Keep the raw response where a report can reach it. A send that fails
      // intermittently is nearly impossible to reproduce on demand, and without this
      // the only evidence left was the rendered sentence — which could not tell a 500
      // apart from a 502 page a proxy happened to return as JSON. Truncated because
      // an error body can be a full HTML page.
      console.error(
        `[sendEmail] ${xhr.status} from ${url}: ${xhr.responseText.slice(0, 500)}`,
      );
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error('Network error while sending'));
    xhr.onabort = () => reject(new Error('Sending was cancelled'));

    xhr.send(form);
  });
}

export async function sendChatMessage(
  token: string,
  companyId: number,
  spaceId: string,
  text: string,
  quote?: { quotedMessageName: string; quotedMessageLastUpdateTime: string },
): Promise<ChatMessage> {
  const res = await fetchWithAuth(token, `${base(companyId)}/companies/${companyId}/chat-messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ spaceId, text, ...quote }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Failed to send chat message');
  }
  return res.json() as Promise<ChatMessage>;
}

export async function disconnectGmail(token: string, companyId: number): Promise<void> {
  const res = await fetchWithAuth(token, `${base(companyId)}/companies/${companyId}/disconnect`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to disconnect Gmail');
}

type Disposition = 'inline' | 'attachment';

// Build an authenticated URL for an email attachment. The JWT rides as a query
// param (not a header) so the URL can be used directly as an <img>/<audio>/
// <video> src or a download link. `disposition` controls the Content-Disposition
// header ('inline' to render/play, 'attachment' to force a download).
export function emailAttachmentUrl(
  token: string,
  companyId: number,
  messageId: string,
  att: EmailAttachment,
  disposition?: Disposition,
): string {
  const params = new URLSearchParams({
    token,
    mimeType: att.mimeType,
    filename: att.filename,
    // filename + size identify the file independently of Gmail's ephemeral
    // attachmentId, so the server can re-resolve a stale id rather than 404. That is
    // what makes `stableEmailAttachmentUrl` (lib/attachment-url.ts) safe to freeze.
    size: String(att.size ?? 0),
  });
  if (disposition) params.set('disposition', disposition);
  // Both ids are encoded for the same reason `emailStateUrl` encodes its own:
  // Outlook ids are base64 and can carry "/" and "=", which would otherwise split
  // the path segment and 404 the route.
  return `${base(companyId)}/companies/${companyId}/emails/${encodeURIComponent(
    messageId,
  )}/attachments/${encodeURIComponent(att.attachmentId)}?${params.toString()}`;
}

// Build an authenticated URL for an uploaded Chat attachment. Only valid when the
// attachment has a `resourceName` (Drive-hosted files use a Drive link instead).
export function chatAttachmentUrl(
  token: string,
  companyId: number,
  att: ChatAttachment,
  disposition?: Disposition,
): string {
  const params = new URLSearchParams({
    token,
    resourceName: att.resourceName ?? '',
    mimeType: att.contentType,
    filename: att.contentName,
  });
  if (disposition) params.set('disposition', disposition);
  return `${base(companyId)}/companies/${companyId}/chat-attachment?${params.toString()}`;
}
