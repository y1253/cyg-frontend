import type { AxiosRequestConfig } from 'axios';
import { fetchWithAuth, http, isHttpError } from './client';
import { base, type EmailAttachment } from './gmail';

/**
 * Provider-backed drafts.
 *
 * A draft lives in the connected mailbox's own Drafts folder — Gmail or Outlook —
 * not in the browser. That is what makes it survive a reload, show up in the user's
 * real mail client, and carry attachments at all (a `File` cannot be serialised, so
 * the old in-memory composer could never have restored one).
 *
 * Listing is deliberately NOT here: the Drafts folder is `fetchEmails(..., 'DRAFT')`,
 * so it reuses the whole existing list, paging and search path.
 */

/** What a draft write hands back. */
export interface DraftRef {
  /**
   * ⚠️ The ONLY id to hold onto. Gmail gives a draft two — the draft resource and
   * the message inside it — and every write is keyed by this one. Storing the
   * message id instead makes the next autosave 404.
   */
  draftId: string;
  messageId: string | null;
  threadId: string | null;
}

/** A draft opened back into the composer. */
export interface DraftDetail extends DraftRef {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  inReplyTo: string;
  references: string;
  attachments: EmailAttachment[];
}

/** The fields a save carries. Everything is optional — a draft is written seconds
 *  after the user starts typing, long before there is a recipient or a subject. */
export interface DraftPayload {
  to?: string;
  cc?: string;
  bcc?: string;
  subject?: string;
  body?: string;
  bodyHtml?: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
  forwardedFrom?: string;
  forwardScope?: 'message' | 'thread';
  /** Graph only, and only on the FIRST save of a reply/forward: names the message to
   *  run createReply/createForward against, which is the only way Graph will set
   *  In-Reply-To and References. */
  replyToMessageId?: string;
  draftKind?: 'reply' | 'forward';
  /**
   * 'false' = this draft has no attachments, so the server can skip re-reading it to
   * protect them. That read is a whole extra Gmail request per autosave, on mailboxes
   * already near the per-user rate limit. Omit it when unsure — absent means the safe
   * path, and a wrong 'false' would delete the user's files.
   */
  hasAttachments?: 'true' | 'false';
  /**
   * 'true' = the file parts in this request are the draft's complete new attachment
   * set. Without it an empty file list is indistinguishable from a text-only save,
   * and guessing either way silently loses something.
   */
  setAttachments?: 'true' | 'false';
}

export async function createDraft(
  token: string,
  companyId: number,
  payload: DraftPayload,
  files?: File[],
): Promise<DraftRef> {
  // multipart because the route also accepts attachments; a text-only save just
  // carries no files. One route means one code path on the server.
  const form = draftForm(payload);
  for (const f of files ?? []) form.append('attachments', f);
  // keepSession: this call always sent its token by hand and never signed out on a 401.
  return draftCall<DraftRef>(
    token,
    {
      method: 'POST',
      url: `${base(companyId)}/companies/${companyId}/drafts`,
      data: form,
      keepSession: true,
    },
    'save',
  );
}

/**
 * Save a draft.
 *
 * `files` undefined is a text-only save and leaves the draft's attachments alone —
 * the common case, and the cheap one. Passing an array (even an empty one) declares
 * the complete new set, which re-uploads every file in it, so callers only do that
 * when the set has actually changed.
 */
export async function updateDraft(
  token: string,
  companyId: number,
  draftId: string,
  payload: DraftPayload,
  files?: File[],
): Promise<DraftRef> {
  const url = `${base(companyId)}/companies/${companyId}/drafts/${encodeURIComponent(draftId)}`;
  if (!files) {
    const body = JSON.stringify(payload);
    // fetch, not axios: `keepalive` must outlive the page (a save fired from `pagehide`).
    const res = await fetchWithAuth(token, url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
      // A save fired from `pagehide` is racing the tab closing, and that is the exact
      // case this feature exists for. `keepalive` lets it outlive the document.
      // Its body cap is 64 KB across all in-flight keepalive requests, so a very long
      // message opts out rather than failing outright -- it has been saved on the
      // ordinary debounce anyway, and only the last few seconds are at stake.
      ...(body.length < 60000 ? { keepalive: true } : {}),
    });
    if (!res.ok) throw new Error(draftError(await res.json().catch(() => null), 'save'));
    return res.json() as Promise<DraftRef>;
  }
  const form = draftForm({ ...payload, setAttachments: 'true' });
  for (const f of files) form.append('attachments', f);
  // keepSession: this call always sent its token by hand and never signed out on a 401.
  return draftCall<DraftRef>(token, { method: 'PATCH', url, data: form, keepSession: true }, 'save');
}

/** Scalar fields as multipart parts. Skips absent ones so "unset" stays unset. */
function draftForm(payload: DraftPayload): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined && value !== null) form.append(key, String(value));
  }
  return form;
}

export async function fetchDraft(
  token: string,
  companyId: number,
  draftId: string,
): Promise<DraftDetail> {
  return draftCall<DraftDetail>(
    token,
    { url: `${base(companyId)}/companies/${companyId}/drafts/${encodeURIComponent(draftId)}` },
    'open',
  );
}

export async function deleteDraft(
  token: string,
  companyId: number,
  draftId: string,
): Promise<void> {
  await draftCall(
    token,
    {
      method: 'DELETE',
      url: `${base(companyId)}/companies/${companyId}/drafts/${encodeURIComponent(draftId)}`,
    },
    'discard',
  );
}

/**
 * Send a draft as the draft.
 *
 * Never rebuild and send the body separately: the provider would keep the original,
 * so the user sees their message twice and has to delete one by hand. It is also the
 * only way an Outlook reply keeps its In-Reply-To/References, which Graph sets on the
 * draft and will not let anyone set on a plain send.
 */
export async function sendDraft(
  token: string,
  companyId: number,
  draftId: string,
): Promise<void> {
  await draftCall(
    token,
    {
      method: 'POST',
      url: `${base(companyId)}/companies/${companyId}/drafts/${encodeURIComponent(draftId)}/send`,
    },
    'send',
  );
}

/** One draft call; a failure answer throws `Error(draftError(body, verb))`. */
async function draftCall<T>(token: string, config: AxiosRequestConfig, verb: string): Promise<T> {
  try {
    return await http<T>({ ...config, token });
  } catch (e) {
    if (!isHttpError(e)) throw e;
    throw new Error(draftError(e.body, verb));
  }
}

/** The server's own wording where it has any — it is written for the user. */
function draftError(errorBody: unknown, verb: string): string {
  // Non-JSON (a proxy 502, an nginx 413) arrives as null. Fall through to the generic line.
  const body = (errorBody ?? null) as { message?: string | string[] } | null;
  if (body && typeof body === 'object') {
    const msg = Array.isArray(body.message) ? body.message[0] : body.message;
    if (msg) return msg;
  }
  return `Couldn't ${verb} the draft. Please try again.`;
}
