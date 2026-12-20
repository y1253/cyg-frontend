import { fetchWithAuth } from './client';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export type FeatureStatus = 'OPEN' | 'VIEWED' | 'PLANNED' | 'DONE' | 'DECLINED';
export const FEATURE_STATUSES: FeatureStatus[] = ['OPEN', 'VIEWED', 'PLANNED', 'DONE', 'DECLINED'];
/** 2026-12-09 */
export type FeatureType = 'BUG' | 'FEATURE';
export const FEATURE_TYPES: FeatureType[] = ['BUG', 'FEATURE'];

/** step8: one customer who asked for a request — where, how, their own words. */
export interface FeatureRequestAsker {
  id: number;
  /** The customer who asked — null for a staff member's ask (`user`). */
  customer: { id: number; name: string; email: string | null } | null;
  /** 2026-12-13: the staff member who asked (the internal app's bug button), else null. */
  user: { id: number; name: string; email: string } | null;
  bookName: string | null;
  conversationId: number | null;
  messageId: number | null;
  channel: string;
  /** What THEY asked, in their own words. */
  request: string;
  createdAt: string;
  /** When their last status message went out (sent by the customer API). */
  notifiedAt: string | null;
  /** 2026-12-12: the status they were last told about. */
  notifiedStatus: string | null;
  notifyError: string | null;
  /** 2026-12-13: how they chose to hear about it — CALL / SMS / EMAIL; null = their account's choice. */
  contactMethod: string | null;
  /** 2026-12-13: the files THEY attached to their ask. */
  attachments: FeatureRequestFile[];
}

/** 2026-12-13: a file a customer attached to a request (stored in R2). */
export interface FeatureRequestFile {
  id: number;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

/** step8: the piece of a customer's live session / screen recording that shows the request. */
export interface FeatureRequestVideo {
  id: number;
  customer: { id: number; name: string } | null;
  /** 2026-12-13: a staff member's recording, else null. */
  user: { id: number; name: string } | null;
  startSec: number;
  endSec: number | null;
  /** PROCESSING | DONE | FAILED */
  status: string;
  hasVideo: boolean;
  error: string | null;
  session: {
    id: number;
    /** AGENT (live assistance) | RECORD (a screen recording from the bug button, no AI). */
    mode: string;
    status: string;
    startedAt: string;
    durationSec: number | null;
    summary: string | null;
    voiceChannel: string;
    hasVideo: boolean;
  };
}

/**
 * step12e: something customers asked for that the app does not do yet, or a bug. step8
 * (2026-12-10): ONE row per bug / feature, shared by everyone who asked.
 */
export interface FeatureRequest {
  id: number;
  type: FeatureType;
  /** The first asker's words. */
  request: string;
  summary: string;
  status: FeatureStatus;
  /** Shown to the customers. */
  staffNote: string | null;
  updatedBy: string | null;
  /** 2026-12-09: when each status was first reached (submitted = `createdAt`). */
  viewedAt: string | null;
  plannedAt: string | null;
  declinedAt: string | null;
  doneAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** How many people asked for it. */
  people: number;
  /** Its place in the queue; null = not queued (complete / declined). */
  queue: { position: number; pinned: boolean } | null;
  customers: FeatureRequestAsker[];
  videos: FeatureRequestVideo[];
  /** step8 (2026-12-20, request #36): the team's comments, oldest first. */
  comments: FeatureRequestComment[];
}

/** step8 (2026-12-20): a comment from the team — every asker is told, with a link. */
export interface FeatureRequestComment {
  id: number;
  text: string;
  createdAt: string;
  author: { id: number; name: string };
}

/** step8: one row of the queue, first in line first. */
export interface QueueEntry {
  /** The request's id. */
  id: number;
  position: number;
  pinned: boolean;
  type: FeatureType;
  summary: string;
  status: FeatureStatus;
  people: number;
  createdAt: string;
}

/** One request's video piece. Token in the query string — a <video> cannot send a header. */
export function requestVideoUrl(token: string, videoId: number): string {
  return `/api/feature-requests/videos/${videoId}?token=${encodeURIComponent(token)}`;
}

/** The whole recording the pieces were cut from. */
/** 2026-12-13: a customer's file, opened in a new tab (the session token rides in the query). */
export function requestFileUrl(token: string, fileId: number): string {
  return `/api/feature-requests/attachments/${fileId}?token=${encodeURIComponent(token)}`;
}

export function sessionVideoUrl(token: string, sessionId: number): string {
  return `/api/feature-requests/sessions/${sessionId}/video?token=${encodeURIComponent(token)}`;
}

async function failure(res: Response, fallback: string): Promise<Error> {
  const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
  const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
  return new Error(message ?? fallback);
}

export async function fetchFeatureRequests(
  token: string,
  status?: FeatureStatus,
  type?: FeatureType,
  sort?: 'queue',
): Promise<FeatureRequest[]> {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (type) params.set('type', type);
  if (sort) params.set('sort', sort);
  const qs = params.size ? `?${params}` : '';
  const res = await fetchWithAuth(token, `/api/feature-requests${qs}`, { headers: JSON_HEADERS });
  if (!res.ok) throw await failure(res, 'Failed to load the feature requests');
  return res.json() as Promise<FeatureRequest[]>;
}

export async function fetchFeatureRequestOpenCount(token: string): Promise<number> {
  const res = await fetchWithAuth(token, '/api/feature-requests/open-count', { headers: JSON_HEADERS });
  if (!res.ok) throw await failure(res, 'Failed to load the count');
  return ((await res.json()) as { count: number }).count;
}

export async function updateFeatureRequest(
  token: string,
  id: number,
  data: { status?: FeatureStatus; staffNote?: string; type?: FeatureType },
): Promise<FeatureRequest> {
  const res = await fetchWithAuth(token, `/api/feature-requests/${id}`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await failure(res, 'Failed to save the request');
  return res.json() as Promise<FeatureRequest>;
}

/** step8 (2026-12-20): a comment from the team; answers the whole request. */
export async function addRequestComment(token: string, id: number, text: string): Promise<FeatureRequest> {
  const res = await fetchWithAuth(token, `/api/feature-requests/${id}/comments`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw await failure(res, 'Failed to add the comment');
  return res.json() as Promise<FeatureRequest>;
}

export async function removeRequestComment(token: string, id: number, commentId: number): Promise<FeatureRequest> {
  const res = await fetchWithAuth(token, `/api/feature-requests/${id}/comments/${commentId}`, {
    method: 'DELETE',
    headers: JSON_HEADERS,
  });
  if (!res.ok) throw await failure(res, 'Failed to remove the comment');
  return res.json() as Promise<FeatureRequest>;
}

export async function fetchRequestQueue(token: string): Promise<QueueEntry[]> {
  const res = await fetchWithAuth(token, '/api/feature-requests/queue', { headers: JSON_HEADERS });
  if (!res.ok) throw await failure(res, 'Failed to load the queue');
  return res.json() as Promise<QueueEntry[]>;
}

/** An admin's move: the request keeps this spot (1 = first). Answers the whole queue. */
export async function pinRequest(token: string, requestId: number, position: number): Promise<QueueEntry[]> {
  const res = await fetchWithAuth(token, `/api/feature-requests/queue/${requestId}/pin`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify({ position }),
  });
  if (!res.ok) throw await failure(res, 'Failed to move the request');
  return res.json() as Promise<QueueEntry[]>;
}

export async function unpinRequest(token: string, requestId: number): Promise<QueueEntry[]> {
  const res = await fetchWithAuth(token, `/api/feature-requests/queue/${requestId}/pin`, {
    method: 'DELETE',
    headers: JSON_HEADERS,
  });
  if (!res.ok) throw await failure(res, 'Failed to unpin the request');
  return res.json() as Promise<QueueEntry[]>;
}
