import { http } from './client';
import { markDialedHere } from '@/lib/dialIntent';
import type {
  CallSummary,
  ConferenceStatus,
  TransferResult,
  TransferStatus,
} from './phone';

const API = '/api';

/** One staff-to-staff call, from the viewing user's point of view. */
export interface InternalCall {
  /**
   * Namespaced inbox id — `intcall:{sid}`, minted server-side.
   *
   * The workspace inbox keys rows and selection off ONE string space shared with
   * internal messages (`intmsg:{id}`), so a numeric message id and a bare uuid sid can
   * never collide inside a shared Set.
   */
  id: string;
  sid: string;
  /** Relative to YOU — the same call is outbound for one participant, inbound for the other. */
  direction: 'inbound' | 'outbound';
  peer: { id: number; name: string };
  at: string;
  durationSec: number | null;
  status: string | null;
  outcome: 'answered' | 'missed' | 'in-progress';
  /**
   * Both TRUE for a call you placed — the same rule `isOwn` applies to a message you
   * sent. Only the receiving side is ever stateful.
   */
  isRead: boolean;
  isCompleted: boolean;
  /**
   * There is audio worth offering a player for. There is deliberately no `hasVoicemail`
   * twin: the internal `<Dial>` has no `<Record>` fallthrough, so an unanswered staff
   * call leaves nothing behind.
   */
  hasRecording: boolean;
  /**
   * The AI one-liner, for the row itself. Null until the worker gets to it, and always
   * null when PHONE_SUMMARIZE_CALLS is off.
   */
  summaryLine: string | null;
}

/** Same four names as `InternalFolder` — one folder chip drives both sources. */
export type InternalCallFolder = 'INBOX' | 'UNCOMPLETED' | 'UNREAD' | 'SENT';

export interface InternalCallListResult {
  calls: InternalCall[];
  nextCursor: number | null;
}

export type InternalCallStateAction =
  | 'read'
  | 'unread'
  | 'complete'
  | 'uncomplete';

export interface InternalCallRecording {
  sid: string;
  durationSec: number;
  createdAt: string | null;
  /** Per-recording playback token, NOT the session token. */
  token: string;
  /** SignalWire's status (`completed`, `in-progress`, `processing`, …). */
  status?: string;
  /** False while SignalWire is still filing it — its media cannot play yet. */
  ready?: boolean;
}

export async function fetchInternalCalls(
  token: string,
  folder: InternalCallFolder = 'INBOX',
  cursor?: number | null,
): Promise<InternalCallListResult> {
  const params = new URLSearchParams({ folder });
  if (cursor) params.set('cursor', String(cursor));
  return http<InternalCallListResult>({
    url: `${API}/internal-calls?${params.toString()}`,
    token,
    errorMessage: 'Failed to load your calls',
  });
}

export async function fetchInternalCallCounts(
  token: string,
): Promise<{ unread: number; uncompleted: number; missedUnread: number }> {
  return http<{ unread: number; uncompleted: number; missedUnread: number }>({
    url: `${API}/internal-calls/counts`,
    token,
    errorMessage: 'Failed to load your call counts',
  });
}

/**
 * Flip read / completed on one call. 204, empty body — mirrors
 * `setInternalMessageState`.
 *
 * A no-op server-side for a call you placed: it already projects as read and completed,
 * so there is nothing the request could have meant.
 */
export async function setInternalCallState(
  token: string,
  sid: string,
  action: InternalCallStateAction,
): Promise<void> {
  await http({
    method: 'PATCH',
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/${action}`,
    token,
    errorMessage: 'Failed to update the call',
  });
}

export async function startInternalCall(
  token: string,
  calleeId: number,
): Promise<{ callSid: string; peer: { id: number; name: string } }> {
  // BEFORE the request — this is the path that was losing its own calls. See
  // `dialIntent.ts`; leg 1 here carries no SIP marker at all, so being the tab that
  // dialled is the only thing distinguishing us from every other browser on the account.
  markDialedHere();
  return http<{ callSid: string; peer: { id: number; name: string } }>({
    method: 'POST',
    url: `${API}/internal-calls`,
    data: { calleeId },
    token,
    errorMessage: 'Could not place the call',
  });
}

export interface InternalCallRecordingsResult {
  recordings: InternalCallRecording[];
  /** The recording is not filed yet — see `CallRecordingsResult.pending`. */
  pending?: boolean;
  summary: CallSummary | null;
}

export async function fetchInternalCallRecordings(
  token: string,
  sid: string,
): Promise<InternalCallRecordingsResult> {
  return http<InternalCallRecordingsResult>({
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/recordings`,
    token,
    errorMessage: 'Failed to load the recording',
  });
}

/**
 * Hand a staff-to-staff call to a third colleague and drop out.
 *
 * Participants only — an admin who is not on the call gets a 404, matching the
 * recordings route and internal messages.
 */
export async function transferInternalCallBlind(
  token: string,
  sid: string,
  targetUserId: number,
): Promise<TransferResult> {
  return http<TransferResult>({
    method: 'POST',
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/transfer/blind`,
    data: { targetUserId },
    token,
    errorMessage: 'Could not transfer the call',
  });
}

/**
 * How a transfer is going — polled by the card the transferring agent is watching.
 *
 * ⚠️ `sid` is the ROOT sid (`info.callSid`), NOT the `transferredSid` the POST returned.
 * `assertParticipant` looks `InternalCall` up by the root, so the transferred leg 404s on
 * exactly the half of transfers where the requester placed the call.
 */
export async function fetchInternalTransferStatus(
  token: string,
  sid: string,
): Promise<TransferStatus> {
  return http<TransferStatus>({
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/transfer-status`,
    token,
    errorMessage: 'Could not check the transfer',
  });
}

// ─── Conference: bring a third colleague onto a staff call ───────────────────
//
// ⚠️ COLLEAGUE-ONLY. There is no `phone` or `contactId` variant here and the server has
// no field that would accept one: a staff call has no caller ID of its own, and
// borrowing a company's support number would bill and brand a client's number — and
// surface the leg in that client's timeline.

function internalConference(
  token: string,
  sid: string,
  op: string,
  body: Record<string, unknown> | undefined,
  fallback: string,
): Promise<ConferenceStatus> {
  return http<ConferenceStatus>({
    method: 'POST',
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/conference/${op}`,
    data: body ?? {},
    token,
    errorMessage: fallback,
  });
}

export function addToInternalConference(
  token: string,
  sid: string,
  targetUserId: number,
): Promise<ConferenceStatus> {
  return internalConference(
    token,
    sid,
    'add',
    { targetUserId },
    'Could not add them to the call',
  );
}

export function setInternalConferenceHold(
  token: string,
  sid: string,
  partyId: string,
  held: boolean,
): Promise<ConferenceStatus> {
  return internalConference(
    token,
    sid,
    'hold',
    { partyId, held },
    held ? 'Could not put them on hold' : 'Could not take them off hold',
  );
}

export function swapInternalConference(
  token: string,
  sid: string,
): Promise<ConferenceStatus> {
  return internalConference(
    token,
    sid,
    'swap',
    undefined,
    'Could not swap calls',
  );
}

export function mergeInternalConference(
  token: string,
  sid: string,
): Promise<ConferenceStatus> {
  return internalConference(
    token,
    sid,
    'merge',
    undefined,
    'Could not merge the calls',
  );
}

export function dropInternalConferenceParty(
  token: string,
  sid: string,
  partyId: string,
): Promise<ConferenceStatus> {
  return internalConference(
    token,
    sid,
    'drop',
    { partyId },
    'Could not remove them from the call',
  );
}

/** ⚠️ `sid` is the ROOT sid, the only one `assertParticipant` can look up. */
export async function fetchInternalConferenceStatus(
  token: string,
  sid: string,
): Promise<ConferenceStatus> {
  return http<ConferenceStatus>({
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/conference-status`,
    token,
    errorMessage: 'Could not check the call',
  });
}

/**
 * End a staff call at the PROVIDER — cancel the legs, not just this browser's dialog.
 *
 * ⚠️ Distinct from `reportInternalCallEnded` below, and both are needed. That one is
 * bookkeeping: it records how the call finished. This one actually stops the ringing.
 * Internal calls used to do only the first, on the grounds that "the `<Dial>` bridge
 * collapses on its own" — true once a leg is established, false while one is still
 * RINGING, because SignalWire does not reliably honour `<Dial timeout>`. So pressing Hang
 * up mid-ring sent one local SIP BYE and left the colleague's phone ringing.
 *
 * ⚠️ Called BEFORE the local BYE, like its company twin: the server asks the provider
 * which legs are live, and after the BYE there are none.
 *
 * Fire-and-forget. The card comes down either way — a bookkeeping or control failure must
 * never leave somebody staring at a call they have visibly hung up on.
 */
export function hangUpInternalCall(token: string, sid: string): void {
  void http({
    method: 'POST',
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/hangup`,
    token,
  }).catch(() => undefined);
}

/**
 * Pause / resume an internal call's recording around a hold — the staff-call twin of
 * `setCallHold` in `api/phone.ts`.
 *
 * ⚠️ A staff call must NOT go through `setCallHold`. That posts to
 * `/phone/companies/:companyId/...` with the caller's WORKSPACE as the company, which the
 * server refuses (403 without an assignment, 404 since a workspace has no support number)
 * — so the recording was never paused and carried the hold music.
 *
 * Best effort and never throws, for the same reason as its twin: the music is played by
 * this browser regardless, and a silent caller is worse than music in a recording.
 */
export async function setInternalCallHold(
  token: string,
  sid: string,
  held: boolean,
): Promise<void> {
  try {
    await http({
      method: 'POST',
      url: `${API}/internal-calls/${encodeURIComponent(sid)}/${held ? 'hold' : 'resume'}`,
      token,
    });
  } catch {
    /* best effort — see the docblock */
  }
}

/**
 * Tell the server how the internal call this browser was on ended.
 *
 * ── WHY THE BROWSER REPORTS AT ALL ─────────────────────────────────────────────
 * No provider-driven path settles this row promptly: SignalWire does not request the
 * `<Dial action>` URL when the caller hangs up, and the child-leg backstop waits five
 * minutes. Until something writes a status the row reads "In progress".
 *
 * ⚠️ Not every browser may send this. A callee tab CANCELled because the user answered on
 * another one has nothing to report — see `context/ended-report.ts`, which returns null
 * for exactly that case and is the reason this is not simply called from every teardown.
 *
 * Fire-and-forget: the call is already over and the card is already gone, so a failed
 * report must never surface as an error. The server's own backstops still run.
 */
export function reportInternalCallEnded(
  token: string,
  sid: string,
  body: { answered: boolean; durationSec: number },
): void {
  void http({
    method: 'POST',
    url: `${API}/internal-calls/${encodeURIComponent(sid)}/ended`,
    data: body,
    token,
  }).catch(() => undefined);
}

/**
 * The same report, from a page that is going away.
 *
 * ⚠️ `keepalive`, or the request is cancelled the moment the document unloads — the same
 * rule `hangUpCallOnUnload` follows. `sendBeacon` would survive too but cannot set an
 * Authorization header, and this route is JWT-guarded.
 */
export function reportInternalCallEndedOnUnload(
  token: string,
  sid: string,
  body: { answered: boolean; durationSec: number },
): void {
  try {
    // fetch, not axios: `keepalive` must outlive the unloading page.
    void fetch(`${API}/internal-calls/${encodeURIComponent(sid)}/ended`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // A page mid-unload is the one place a throw here would be invisible anyway.
  }
}
