import type { AxiosRequestConfig } from 'axios';
import { handleUnauthorized, http, isHttpError } from './client';
import { formatE164 } from '@/lib/phone';

const API = '/api';

// ─── Types — mirror `server/src/whatsapp/whatsapp.types.ts` ──────────────────
//
// Unlike SMS, WhatsApp is PERSISTED on our side: the Cloud API has no "list messages"
// endpoint, so every row here was stored from a webhook delivery (or from our own send).

export type WhatsAppDeliveryStatus = 'sent' | 'delivered' | 'read' | 'failed';
export type WhatsAppMediaStatus = 'pending' | 'ready' | 'failed';
export type WhatsAppMessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'sticker'
  | 'location'
  | 'contacts'
  | 'reaction'
  | 'interactive'
  | 'button'
  | 'unsupported';

export interface WhatsAppAccount {
  companyId: number;
  wabaId: string;
  phoneNumberId: string;
  displayPhoneNumber: string;
  verifiedName: string | null;
  /** Attached with the server's own token rather than through Embedded Signup. */
  usesFirmToken: boolean;
  /** SIGNUP = Meta popup, FIRM = "Use firm number", GENERATED = made from the support number. */
  origin: 'SIGNUP' | 'FIRM' | 'GENERATED';
  /** Only CONNECTED sends or receives; the others exist while a generated number verifies. */
  setupStatus: WhatsAppSetupStatus;
  /** Why setup failed, in words an admin can act on. */
  setupError: string | null;
  connectedAt: string;
}

export type WhatsAppSetupStatus = 'PENDING_CODE' | 'VERIFYING' | 'CONNECTED' | 'FAILED';

/** Setup still running — the account is polled until it settles. */
export function isWhatsAppSettingUp(account: WhatsAppAccount | null | undefined): boolean {
  return account?.setupStatus === 'PENDING_CODE' || account?.setupStatus === 'VERIFYING';
}

export interface WhatsAppConnectResult {
  account: WhatsAppAccount;
  /** The number was saved but a follow-up step (registration) did not succeed. */
  warning: string | null;
}

export interface WhatsAppClientConfig {
  appId: string | null;
  configId: string | null;
  graphVersion: string;
  /** WHATSAPP_TOKEN + WHATSAPP_BUSINESS_ACCOUNT_ID are set, so numbers can be generated. */
  generateAvailable: boolean;
}

export interface WhatsAppItem {
  /** `wa:{messageId}` — namespaced like `swsms:`, the inbox's shared id space. */
  id: string;
  messageId: number;
  kind: 'whatsapp';
  direction: 'inbound' | 'outbound';
  /** The customer's WhatsApp id: digits only, no "+". */
  peer: string;
  peerName: string | null;
  type: WhatsAppMessageType;
  body: string | null;
  isVoice: boolean;
  durationSec: number | null;
  /** What the client said. Absent until somebody asks for it. */
  transcript?: string;
  /** ready | skipped | failed. Absent until a transcription has been attempted. */
  transcriptStatus?: string;
  hasMedia: boolean;
  mediaStatus: WhatsAppMediaStatus | null;
  mimeType: string | null;
  filename: string | null;
  size: number | null;
  status: WhatsAppDeliveryStatus | null;
  errorCode: string | null;
  /**
   * The message this one natively replies to, as OUR id. Null when it is not a reply, and
   * also when the quoted message falls outside the loaded page — the bubble renders that
   * as an unresolved quote rather than chasing it.
   */
  replyToMessageId: number | null;
  /** ISO. The merge key against every other channel. */
  at: string;
  isRead: boolean;
  isCompleted: boolean;
  /**
   * Only on a smart-send message still in the queue, listed in the inbox on page 1. Its id
   * is `pending:outbox:{id}`, so every `isPendingId` guard keeps it away from read,
   * complete, select and anchor actions.
   */
  outboxStatus?: 'MATCHING' | 'AWAITING_TEMPLATE' | 'SENDING' | 'FAILED';
  /** A reason a user can read, on FAILED only. */
  outboxError?: string | null;
}

export interface WhatsAppTimelineResult {
  items: WhatsAppItem[];
  nextCursor: number | null;
  hasMore: boolean;
  connected: boolean;
}

export interface WhatsAppThreadResult {
  messages: WhatsAppItem[];
  peer: string;
  peerName: string | null;
  /** Free-form replies are accepted only before this. Null = the customer never wrote. */
  windowOpenUntil: string | null;
  connected: boolean;
  /** Messages typed outside the 24-hour window that are still on their way (smart send). */
  pending: WhatsAppOutboxItem[];
}

/**
 * A message the server is still turning into something WhatsApp will deliver.
 *
 * Deliberately carries no template name or values: the user wrote `text`, and that is all
 * they ever see.
 */
export interface WhatsAppOutboxItem {
  id: number;
  text: string;
  status: 'MATCHING' | 'AWAITING_TEMPLATE' | 'SENDING' | 'FAILED';
  /** A reason the user can read, on FAILED only. */
  error: string | null;
  createdAt: string;
}

/** What a smart send answered: sent there and then, or queued behind a template. */
export type WhatsAppSmartSendResult =
  | { kind: 'sent'; message: WhatsAppItem }
  | { kind: 'queued'; pending: WhatsAppOutboxItem };

export type WhatsAppStateAction = 'read' | 'unread' | 'complete' | 'uncomplete';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * A failed request, carrying the server's machine-readable `code` when it sent one — how
 * the card tells "no support number yet" (open the buy popup) from any other failure.
 */
export class WhatsAppRequestError extends Error {
  // Assigned in the body: parameter properties are not erasable syntax, which this
  // project's tsconfig (`erasableSyntaxOnly`) forbids.
  readonly code: string | null;

  constructor(message: string, code: string | null) {
    super(message);
    this.name = 'WhatsAppRequestError';
    this.code = code;
  }
}

/** Server `code` for a company with no support number. Mirrors the server constant. */
export const NO_SUPPORT_NUMBER = 'NO_SUPPORT_NUMBER';

/**
 * One call; a server failure becomes a `WhatsAppRequestError` — Nest's message verbatim
 * (else `fallback`) plus the body's `code`.
 */
async function waCall<T>(
  token: string,
  config: AxiosRequestConfig,
  fallback: string,
): Promise<T> {
  try {
    return await http<T>({ ...config, token, errorMessage: fallback });
  } catch (e) {
    if (!isHttpError(e)) throw e;
    const code = (e.body as { code?: unknown } | null)?.code;
    throw new WhatsAppRequestError(e.message, typeof code === 'string' ? code : null);
  }
}

/** One call whose failure (an answered non-2xx) quietly returns `fallback`. */
async function waQuiet<T>(token: string, url: string, fallback: T): Promise<T> {
  try {
    return await http<T>({ url, token });
  } catch (e) {
    if (isHttpError(e)) return fallback;
    throw e;
  }
}

const ITEM_PREFIX = 'wa:';

/** `wa:12` -> 12. The state routes take our numeric id, never the inbox string. */
export function whatsappMessageIdOf(itemId: string): number {
  return Number(itemId.startsWith(ITEM_PREFIX) ? itemId.slice(ITEM_PREFIX.length) : itemId);
}

/** A WhatsApp id is E.164 without the "+". */
export function formatWhatsAppNumber(peer: string): string {
  return formatE164(`+${peer}`);
}

export function whatsappPeerLabel(item: { peer: string; peerName: string | null }): string {
  return item.peerName || formatWhatsAppNumber(item.peer);
}

/** Mirrors the server's `whatsappPreview`: a label for a message with no text. */
export function whatsappPreviewText(item: Pick<WhatsAppItem, 'type' | 'body' | 'isVoice'>): string {
  if (item.body) return item.body;
  switch (item.type) {
    case 'audio':
      return item.isVoice ? 'Voice message' : 'Audio';
    case 'image':
      return 'Photo';
    case 'video':
      return 'Video';
    case 'document':
      return 'Document';
    case 'sticker':
      return 'Sticker';
    case 'location':
      return 'Location';
    case 'contacts':
      return 'Contact';
    case 'unsupported':
      return 'Unsupported message';
    default:
      return '(no text)';
  }
}

/** `75` -> `1:15`. */
export function formatVoiceDuration(totalSec: number | null): string {
  if (totalSec == null || totalSec < 0) return '';
  const m = Math.floor(totalSec / 60);
  const s = Math.floor(totalSec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Playable / viewable URL for a message's media.
 *
 * Token in the query string because an `<img>`/`<audio>` cannot send a header — the
 * internal-attachments pattern. `playback` asks for the mp3 made from an audio message,
 * which plays in every browser (Safari cannot be relied on for WhatsApp's Ogg/Opus).
 */
export function whatsappMediaUrl(
  token: string,
  messageId: number,
  opts: { playback?: boolean; download?: boolean } = {},
): string {
  const params = new URLSearchParams({ token });
  if (opts.playback) params.set('variant', 'playback');
  if (opts.download) params.set('download', '1');
  return `${API}/whatsapp/media/${messageId}?${params.toString()}`;
}

// ─── Account ─────────────────────────────────────────────────────────────────

export async function fetchWhatsAppConfig(token: string): Promise<WhatsAppClientConfig> {
  return waCall<WhatsAppClientConfig>(
    token,
    { url: `${API}/whatsapp/config` },
    'Failed to load WhatsApp settings',
  );
}

export async function fetchWhatsAppAccount(
  token: string,
  companyId: number,
): Promise<WhatsAppAccount | null> {
  const body = await waCall<{ account: WhatsAppAccount | null }>(
    token,
    { url: `${API}/whatsapp/companies/${companyId}/account` },
    'Failed to load the WhatsApp connection',
  );
  return body.account;
}

/** Finish Embedded Signup. The code dies 30s after the popup closes — call immediately. */
export async function connectWhatsApp(
  token: string,
  companyId: number,
  data: { code: string; wabaId: string; phoneNumberId: string },
): Promise<WhatsAppConnectResult> {
  return waCall<WhatsAppConnectResult>(
    token,
    { method: 'POST', url: `${API}/whatsapp/companies/${companyId}/connect`, data },
    'Failed to connect WhatsApp',
  );
}


/**
 * Make the company's WhatsApp number from its support number. Resolves as soon as Meta has
 * been asked for the code (`setupStatus: 'PENDING_CODE'`); poll the account for the rest.
 */
export async function generateWhatsApp(
  token: string,
  companyId: number,
): Promise<WhatsAppAccount> {
  return waCall<WhatsAppAccount>(
    token,
    { method: 'POST', url: `${API}/whatsapp/companies/${companyId}/generate` },
    'Failed to generate a WhatsApp account',
  );
}

export async function disconnectWhatsApp(token: string, companyId: number): Promise<void> {
  await waCall(
    token,
    { method: 'DELETE', url: `${API}/whatsapp/companies/${companyId}/account` },
    'Failed to disconnect WhatsApp',
  );
}

// ─── Messages ────────────────────────────────────────────────────────────────

/** One page, newest first. `cursor` is the last page's `nextCursor`. */
export async function fetchWhatsAppTimeline(
  token: string,
  companyId: number,
  cursor?: number,
  limit = 25,
): Promise<WhatsAppTimelineResult> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set('cursor', String(cursor));
  return waCall<WhatsAppTimelineResult>(
    token,
    { url: `${API}/whatsapp/companies/${companyId}/timeline?${params.toString()}` },
    'Failed to load WhatsApp messages',
  );
}

export async function fetchWhatsAppThread(
  token: string,
  companyId: number,
  peer: string,
): Promise<WhatsAppThreadResult> {
  return waCall<WhatsAppThreadResult>(
    token,
    { url: `${API}/whatsapp/companies/${companyId}/thread?peer=${encodeURIComponent(peer)}` },
    'Failed to load the conversation',
  );
}

export async function fetchWhatsAppCounts(
  token: string,
  companyId: number,
): Promise<{ unread: number; uncompleted: number }> {
  return waQuiet(token, `${API}/whatsapp/companies/${companyId}/counts`, {
    unread: 0,
    uncompleted: 0,
  });
}

/**
 * One approved message template, flattened to what the picker needs.
 *
 * Mirrors `WhatsAppTemplateDto`. Only the BODY is modelled — a template with a media
 * header needs a media id, which is a different feature.
 */
export interface WhatsAppTemplate {
  id: string | null;
  name: string;
  /** Meta's own code, e.g. `en_US`. Sent back verbatim. */
  language: string;
  category: string;
  /** The copy, `{{1}}` placeholders intact. Null for a template with no BODY component. */
  body: string | null;
  variableCount: number;
  /** Meta's review state. Only APPROVED can be sent — see `isSendableTemplate`. */
  status: string;
  /** Why Meta refused it. The only thing that says what to change. */
  rejectedReason: string | null;
}

/** Only an APPROVED template may carry a message. Mirrors the server rule of the same name. */
export function isSendableTemplate(t: WhatsAppTemplate): boolean {
  return t.status === 'APPROVED' && t.body !== null;
}

/** What the create form may submit. AUTHENTICATION is excluded — see the server's list. */
export const TEMPLATE_CATEGORIES = ['UTILITY', 'MARKETING'] as const;

/**
 * The templates this company may send.
 *
 * Returns [] rather than failing when Meta refuses the listing permission — the server
 * decides that, so an empty picker is a legitimate answer and not an error to surface.
 */
export async function fetchWhatsAppTemplates(
  token: string,
  companyId: number,
): Promise<WhatsAppTemplate[]> {
  return waCall<WhatsAppTemplate[]>(
    token,
    { url: `${API}/whatsapp/companies/${companyId}/templates` },
    'Failed to load templates',
  );
}

/**
 * Submit a template for Meta's review.
 *
 * ⚠️ Fails loudly, unlike the listing above. An empty picker is a legitimate answer to
 * "what can I send"; a silently swallowed submission would leave somebody waiting for a
 * review that was never requested.
 */
export async function createWhatsAppTemplate(
  token: string,
  companyId: number,
  input: {
    name: string;
    language: string;
    category: string;
    body: string;
    examples: string[];
  },
): Promise<WhatsAppTemplate> {
  return waCall<WhatsAppTemplate>(
    token,
    { method: 'POST', url: `${API}/whatsapp/companies/${companyId}/templates`, data: input },
    'Failed to create the template',
  );
}

/**
 * Send an approved template — the only way to write outside the 24-hour window, and
 * therefore the only way to open a conversation.
 */
export async function sendWhatsAppTemplate(
  token: string,
  companyId: number,
  input: { to: string; name: string; language: string; variables: string[] },
): Promise<WhatsAppItem> {
  return waCall<WhatsAppItem>(
    token,
    {
      method: 'POST',
      url: `${API}/whatsapp/companies/${companyId}/messages/template`,
      data: input,
    },
    'Failed to send the template',
  );
}

/**
 * Send what the user typed, whatever the 24-hour window says. Inside it this is a plain
 * text; outside it the server finds or creates a template in the background.
 */
export async function sendWhatsAppSmart(
  token: string,
  companyId: number,
  to: string,
  text: string,
): Promise<WhatsAppSmartSendResult> {
  return waCall<WhatsAppSmartSendResult>(
    token,
    {
      method: 'POST',
      url: `${API}/whatsapp/companies/${companyId}/messages/smart`,
      data: { to, text },
    },
    'Failed to send the message',
  );
}

/** Retry (`retry`) or drop (`discard`) a message that has not been sent. */
export async function whatsAppOutboxAction(
  token: string,
  companyId: number,
  id: number,
  action: 'retry' | 'discard',
): Promise<void> {
  const base = `${API}/whatsapp/companies/${companyId}/outbox/${id}`;
  await waCall(
    token,
    {
      method: action === 'retry' ? 'POST' : 'DELETE',
      url: action === 'retry' ? `${base}/retry` : base,
    },
    'That did not work',
  );
}

export async function sendWhatsAppText(
  token: string,
  companyId: number,
  to: string,
  body: string,
  /** Reply natively to this message — OUR id; Meta's wamid never leaves the server. */
  replyToMessageId?: number,
): Promise<WhatsAppItem> {
  return waCall<WhatsAppItem>(
    token,
    {
      method: 'POST',
      url: `${API}/whatsapp/companies/${companyId}/messages`,
      data: { to, body, replyToMessageId },
    },
    'Failed to send the message',
  );
}

/**
 * Meta's caption ceiling — a QUARTER of the 4096 a plain text message allows, so the
 * composer's counter has to switch when a file is attached.
 */
export const WHATSAPP_CAPTION_LIMIT = 1024;

/**
 * Will WhatsApp show a caption on this file?
 *
 * Image, video and document only; audio and stickers silently discard one. The composer
 * disables the field rather than letting somebody type a sentence the recipient never sees.
 *
 * ⚠️ Mirrors the server's `whatsappMediaKind` + `whatsappAcceptsCaption` pair
 * (`whatsapp.util.ts`), which is what actually decides the kind and drops the caption. This
 * copy only has a File to look at, so it deliberately asks the WEAKER question — "could
 * this ever be an image or a video" — and errs toward offering the field: a caption the
 * server then drops is a small loss, while wrongly disabling it on a photo would be a
 * missing feature with no explanation.
 */
export function fileAcceptsCaption(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  return !mime.startsWith('audio/');
}

/**
 * Send an attached file — anything at all; the server decides whether WhatsApp takes it
 * as an image, a video, an audio file or a document.
 *
 * XHR for the same reason as the voice note above: a 100 MB document takes minutes and the
 * composer has to show a progress bar rather than looking frozen.
 */
export function sendWhatsAppMedia(
  token: string,
  companyId: number,
  to: string,
  file: File,
  opts: { caption?: string; replyToMessageId?: number } = {},
  onProgress?: (fraction: number) => void,
): Promise<WhatsAppItem> {
  const form = new FormData();
  form.set('to', to);
  form.set('file', file, file.name);
  if (opts.caption) form.set('caption', opts.caption);
  if (opts.replyToMessageId !== undefined) {
    form.set('replyToMessageId', String(opts.replyToMessageId));
  }
  const url = `${API}/whatsapp/companies/${companyId}/messages/media`;

  // XHR, not axios: an upload with progress — left exactly as it was.
  return new Promise<WhatsAppItem>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
      };
    }
    xhr.onload = () => {
      if (xhr.status === 401) {
        handleUnauthorized();
        reject(new Error('Your session expired'));
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as WhatsAppItem);
        } catch {
          reject(new Error('The file was sent, but the reply could not be read'));
        }
        return;
      }
      let message = 'Failed to send the file';
      try {
        const body = JSON.parse(xhr.responseText) as { message?: string | string[] };
        if (body.message) message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
      } catch {
        // non-JSON error body (e.g. a proxy page)
      }
      // nginx refuses an over-large body before Node ever sees it, so there is no
      // service message to quote here.
      if (xhr.status === 413) message = 'That file is too large to send.';
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error('Network error while sending the file'));
    xhr.send(form);
  });
}

export async function markWhatsAppItem(
  token: string,
  companyId: number,
  messageId: number,
  action: WhatsAppStateAction,
): Promise<void> {
  await waCall(
    token,
    { method: 'PATCH', url: `${API}/whatsapp/companies/${companyId}/items/${messageId}/${action}` },
    `Failed to mark ${action}`,
  );
}

/**
 * One template THIS company submitted, as the inbox strip shows it.
 *
 * Different from `WhatsAppTemplate`, which is WABA-wide and answers "what may I send".
 * This is company-scoped and answers "what did we submit" — including the ones that were
 * rejected, which the picker deliberately never offers.
 */
export interface WhatsAppSubmission {
  id: number;
  name: string;
  language: string;
  category: string;
  body: string;
  examples: string[];
  status: string;
  rejectedReason: string | null;
  submittedAt: string;
}

/** A template drafted by the system, ready to fill the create form. */
export interface GeneratedTemplateDraft {
  name: string;
  category: string;
  body: string;
  examples: string[];
  variableCount: number;
}

/**
 * A template whose review has finished, one way or the other.
 *
 * ⚠️ Twin of `isSettledTemplateStatus` in server `whatsapp/whatsapp.util.ts`. It decides
 * when the status poll STOPS, so if the two disagree one side polls for ever and the
 * other stops too early.
 */
export function isSettledTemplateStatus(status: string): boolean {
  return status !== 'PENDING' && status !== 'IN_APPEAL';
}

export async function fetchTemplateSubmissions(
  token: string,
  companyId: number,
): Promise<WhatsAppSubmission[]> {
  // Quiet, like the template list beside it: a strip that cannot load is a missing strip,
  // never a broken inbox.
  return waQuiet<WhatsAppSubmission[]>(
    token,
    `${API}/whatsapp/companies/${companyId}/template-submissions`,
    [],
  );
}

export async function dismissTemplateSubmission(
  token: string,
  companyId: number,
  id: number,
): Promise<void> {
  await http({
    method: 'PATCH',
    url: `${API}/whatsapp/companies/${companyId}/template-submissions/${id}/dismiss`,
    token,
    errorMessage: 'Could not dismiss that template',
    serverMessage: false,
  });
}

export async function generateWhatsAppTemplate(
  token: string,
  companyId: number,
  description: string,
): Promise<GeneratedTemplateDraft> {
  // Loud, like `createWhatsAppTemplate`: the user pressed a button and is waiting.
  return http<GeneratedTemplateDraft>({
    method: 'POST',
    url: `${API}/whatsapp/companies/${companyId}/templates/generate`,
    data: { description },
    token,
    errorMessage: 'Could not draft a template',
  });
}

/**
 * What a client said in a voice note, as text.
 *
 * On demand and then kept server-side, so the second reader pays nothing. Throws with the
 * server's own sentence — "that voice note has not finished downloading yet" is something
 * the reader can act on by waiting, and a generic failure is not.
 */
export async function transcribeWhatsAppVoice(
  token: string,
  companyId: number,
  messageId: number,
): Promise<{ transcript: string | null; status: string }> {
  return http<{ transcript: string | null; status: string }>({
    method: 'POST',
    url: `${API}/whatsapp/companies/${companyId}/messages/${messageId}/transcribe`,
    token,
    errorMessage: 'Could not transcribe that voice note',
  });
}
