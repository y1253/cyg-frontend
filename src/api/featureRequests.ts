import { http } from './client';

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
  /** step11 (2026-12-28): their private chat with the team — size, replies no admin opened, last one. */
  chat: { count: number; unread: number; lastAt: string | null };
}

/** step11 (2026-12-28): one message of an asker's private chat with the team. */
export interface RequestChatMessage {
  id: number;
  /** IN = the asker wrote, OUT = the team. */
  direction: 'IN' | 'OUT';
  text: string;
  createdAt: string;
  /** OUT: the admin who wrote it. */
  author: { id: number; name: string } | null;
  askerReadAt: string | null;
  /** OUT to a customer: when it was texted / emailed, or why not. */
  notifiedAt: string | null;
  notifyError: string | null;
}

export interface RequestChatThread {
  linkId: number;
  requestId: number;
  asker: { kind: 'customer' | 'staff'; id: number; name: string };
  messages: RequestChatMessage[];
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
  /** The old note to the customers (read-only since step11 — the team writes comments / chats). */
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
  /** step11 (2026-12-28): askers' private replies no admin opened yet. */
  unreadChats: number;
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

/** 2026-12-29: one page of the list (infinite scroll); `nextOffset` null = the last page. */
export interface FeatureRequestsPage {
  items: FeatureRequest[];
  nextOffset: number | null;
}

export interface FeatureRequestsQuery {
  status?: FeatureStatus;
  type?: FeatureType;
  sort?: 'queue';
  /** Only the request at this place in the queue (searched on the server). */
  queue?: number;
  offset?: number;
  limit?: number;
}

export function fetchFeatureRequests(token: string, query: FeatureRequestsQuery = {}): Promise<FeatureRequestsPage> {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) params.set(k, String(v));
  const qs = params.size ? `?${params}` : '';
  return http<FeatureRequestsPage>({
    url: `/api/feature-requests${qs}`,
    token,
    errorMessage: 'Failed to load the feature requests',
  });
}

/** 2026-12-29: one request — a `?request=<id>` link to a row not on a loaded page. */
export function fetchFeatureRequest(token: string, id: number): Promise<FeatureRequest> {
  return http<FeatureRequest>({
    url: `/api/feature-requests/${id}`,
    token,
    errorMessage: 'Failed to load the request',
  });
}

/** `count` = requests nobody looked at; step11: `unreadChats` = askers' replies nobody opened. */
export function fetchFeatureRequestOpenCount(token: string): Promise<{ count: number; unreadChats: number }> {
  return http<{ count: number; unreadChats: number }>({
    url: '/api/feature-requests/open-count',
    token,
    errorMessage: 'Failed to load the count',
  });
}

/** step11 (2026-12-28): one asker's private chat; opening it marks their replies read. */
export function fetchRequestChat(token: string, linkId: number): Promise<RequestChatThread> {
  return http<RequestChatThread>({
    url: `/api/feature-requests/links/${linkId}/chat`,
    token,
    errorMessage: 'Failed to load the chat',
  });
}

export function sendRequestChat(token: string, linkId: number, text: string): Promise<RequestChatThread> {
  return http<RequestChatThread>({
    method: 'POST',
    url: `/api/feature-requests/links/${linkId}/chat`,
    data: { text },
    token,
    errorMessage: 'Failed to send the message',
  });
}

export function updateFeatureRequest(
  token: string,
  id: number,
  data: { status?: FeatureStatus; type?: FeatureType },
): Promise<FeatureRequest> {
  return http<FeatureRequest>({
    method: 'PATCH',
    url: `/api/feature-requests/${id}`,
    data,
    token,
    errorMessage: 'Failed to save the request',
  });
}

/** step8 (2026-12-20): a comment from the team; answers the whole request. */
export function addRequestComment(token: string, id: number, text: string): Promise<FeatureRequest> {
  return http<FeatureRequest>({
    method: 'POST',
    url: `/api/feature-requests/${id}/comments`,
    data: { text },
    token,
    errorMessage: 'Failed to add the comment',
  });
}

export function removeRequestComment(token: string, id: number, commentId: number): Promise<FeatureRequest> {
  return http<FeatureRequest>({
    method: 'DELETE',
    url: `/api/feature-requests/${id}/comments/${commentId}`,
    token,
    errorMessage: 'Failed to remove the comment',
  });
}

export function fetchRequestQueue(token: string): Promise<QueueEntry[]> {
  return http<QueueEntry[]>({ url: '/api/feature-requests/queue', token, errorMessage: 'Failed to load the queue' });
}

/** An admin's move: the request keeps this spot (1 = first). Answers the whole queue. */
export function pinRequest(token: string, requestId: number, position: number): Promise<QueueEntry[]> {
  return http<QueueEntry[]>({
    method: 'PATCH',
    url: `/api/feature-requests/queue/${requestId}/pin`,
    data: { position },
    token,
    errorMessage: 'Failed to move the request',
  });
}

export function unpinRequest(token: string, requestId: number): Promise<QueueEntry[]> {
  return http<QueueEntry[]>({
    method: 'DELETE',
    url: `/api/feature-requests/queue/${requestId}/pin`,
    token,
    errorMessage: 'Failed to unpin the request',
  });
}
