import axios, { type AxiosRequestConfig } from 'axios';

const INACTIVITY_KEYS = ['token', 'user', 'lastActivity'];

/** localStorage key of the signed-in staff member's JWT (written by `AuthContext`). */
export const TOKEN_KEY = 'token';

/** Set when the server says this device's session was ended; read once by the login page. */
const SIGNED_OUT_KEY = 'signedOutNotice';

/**
 * Drop the session and bounce to the login page. Called by the axios interceptor below on
 * a 401 of a signed-in call, and exported for the paths that do not go through axios (the
 * XHR uploads that need progress, the `keepalive` fetches, the realtime long poll) — they
 * must handle an expired token the same way; a long upload is exactly when one is most
 * likely to lapse.
 *
 * `code` is the 401 body's `code`. `SESSION_ENDED` means the server ended this
 * device's session (an admin signed it out, or a login elsewhere took over a session
 * that had gone quiet), and the login page says so rather than appearing from nowhere.
 */
export function handleUnauthorized(code?: string): void {
  INACTIVITY_KEYS.forEach(k => localStorage.removeItem(k));
  if (code === 'SESSION_ENDED') {
    try { sessionStorage.setItem(SIGNED_OUT_KEY, '1'); } catch { /* private mode */ }
  }
  window.location.href = '/login';
}

/** Was this device just signed out by the server? Clears the flag. */
export function takeSignedOutNotice(): boolean {
  try {
    const set = sessionStorage.getItem(SIGNED_OUT_KEY) === '1';
    sessionStorage.removeItem(SIGNED_OUT_KEY);
    return set;
  } catch {
    return false;
  }
}

/** The `code` of a 401 body, without consuming the response the caller will read. */
export async function unauthorizedCode(res: Response): Promise<string | undefined> {
  const body = (await res.clone().json().catch(() => null)) as { code?: unknown } | null;
  return typeof body?.code === 'string' ? body.code : undefined;
}

/**
 * Plain `fetch` with the token — ONLY for what axios cannot do: `keepalive` requests that
 * must outlive the page, the realtime long poll, and streamed / byte reads. Everything
 * else goes through `http()` / `APIClient`. Signs out on any 401.
 */
export async function fetchWithAuth(token: string, url: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) handleUnauthorized(await unauthorizedCode(res));
  return res;
}

// ---------------------------------------------------------------------------
// ApiError — every failed axios call throws one.
// ---------------------------------------------------------------------------

/** A failed API call: the message to show, plus the HTTP status (0 = no answer) and the body. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

/** True when `error` is an `ApiError` with this HTTP status. */
export function isApiStatus(error: unknown, status: number): error is ApiError {
  return error instanceof ApiError && error.status === status;
}

/**
 * True when the server ANSWERED with a failure status (what `!res.ok` was with `fetch`).
 * A network failure (no answer, status 0) is not one — `fetch` rejected on those.
 */
export function isHttpError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status > 0;
}

/** True for a failure with no answer at all (offline, proxy) — `ApiError` status 0. */
export function isNetworkError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 0;
}

/** The `message` of an error body. An array (class-validator) is joined by ', ', as the old fetch helpers did. */
export function bodyMessage(body: unknown): string | undefined {
  const raw = (body ?? null) as { message?: unknown } | null;
  const message = raw && typeof raw === 'object' ? raw.message : undefined;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string' && message) return message;
  return undefined;
}

// ---------------------------------------------------------------------------
// axios: the ONE HTTP client every api file uses.
// ---------------------------------------------------------------------------

declare module 'axios' {
  interface AxiosRequestConfig {
    /** The session to send (the caller's token); unset = the one `AuthContext` keeps in localStorage. */
    token?: string | null;
    /** A public call (login …): no token, so a 401 never signs anyone out. */
    anonymous?: boolean;
    /** The message of the `ApiError` when the server sends none (or `serverMessage` is false). */
    errorMessage?: string;
    /** false = always `errorMessage`, never the server's own `message`. Default true. */
    serverMessage?: boolean;
    /**
     * true = a 401 does NOT sign the device out (it is still an `ApiError`). Only for the
     * few calls that always sent their token by hand and never signed out.
     */
    keepSession?: boolean;
  }
}

/** Relative `/api/...` paths, as with `fetch` (Vite / nginx proxy `/api`). */
export const axiosInstance = axios.create();

// The token on every call but the anonymous ones. Only a call that carried a token is
// "signed out" by a 401 (below).
axiosInstance.interceptors.request.use((config) => {
  if (config.anonymous) return config;
  const token = config.token !== undefined ? config.token : localStorage.getItem(TOKEN_KEY);
  if (token !== null) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

/** An error body read as JSON — a `responseType: 'blob'` / `'text'` call gets its error as a Blob / string. */
async function errorBody(data: unknown): Promise<unknown> {
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      return JSON.parse(await data.text());
    } catch {
      return null;
    }
  }
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }
  return data ?? null;
}

// A 401 on a signed-in call signs out (with the body's `code`, so the login page can say
// "you were signed out"); every failure becomes an `ApiError`; a cancelled request is
// rethrown as the DOMException `AbortError` a cancelled `fetch` threw, so callers that
// check for it keep working.
axiosInstance.interceptors.response.use(
  (res) => res,
  async (error: unknown) => {
    if (axios.isCancel(error)) throw new DOMException('The operation was aborted.', 'AbortError');
    if (!axios.isAxiosError(error)) throw error;
    const config = error.config;
    const res = error.response;
    if (!res) throw new ApiError(config?.errorMessage ?? 'Failed to fetch', 0, null);
    const body = await errorBody(res.data);
    if (res.status === 401 && config?.headers?.Authorization && !config.keepSession) {
      const code = (body as { code?: unknown } | null)?.code;
      handleUnauthorized(typeof code === 'string' ? code : undefined);
    }
    const fromServer = config?.serverMessage === false ? undefined : bodyMessage(body);
    throw new ApiError(
      fromServer ?? config?.errorMessage ?? `Request failed (${res.status})`,
      res.status,
      body,
    );
  },
);

/**
 * One call's answer body; failures throw `ApiError`. An empty body (Nest's answer for a
 * `null` return — a 200 with zero bytes) comes back as `null`, never as `''`.
 */
export function http<T>(config: AxiosRequestConfig): Promise<T> {
  return axiosInstance.request<T>(config).then((res) => emptyToNull(res.data));
}

function emptyToNull<T>(data: T): T {
  return (data === '' ? null : data) as T;
}

/**
 * A REST resource at `endpoint` (e.g. `/api/notes`). Generic on purpose: no
 * endpoint-specific methods — pass the token, `params`, `errorMessage`, `responseType` …
 * through `config`. Sub-paths (`/api/todos/:id/resolve`) go through `http()`.
 */
export class APIClient<T> {
  private readonly endpoint: string;

  constructor(endpoint: string) {
    this.endpoint = endpoint;
  }

  private url(id?: number | string): string {
    return id === undefined ? this.endpoint : `${this.endpoint}/${id}`;
  }

  getAll = (config?: AxiosRequestConfig) =>
    http<T[]>({ ...config, method: 'GET', url: this.endpoint });

  get = (id: number | string, config?: AxiosRequestConfig) =>
    http<T>({ ...config, method: 'GET', url: this.url(id) });

  post = <TBody = Partial<T>, TResult = T>(data: TBody, config?: AxiosRequestConfig) =>
    http<TResult>({ ...config, method: 'POST', url: this.endpoint, data });

  put = <TBody = Partial<T>, TResult = T>(id: number | string, data: TBody, config?: AxiosRequestConfig) =>
    http<TResult>({ ...config, method: 'PUT', url: this.url(id), data });

  patch = <TBody = Partial<T>, TResult = T>(id: number | string, data: TBody, config?: AxiosRequestConfig) =>
    http<TResult>({ ...config, method: 'PATCH', url: this.url(id), data });

  delete = (id: number | string, config?: AxiosRequestConfig) =>
    http<unknown>({ ...config, method: 'DELETE', url: this.url(id) }).then(() => undefined);
}

/** A file the API serves (it needs the token, so no plain link), as a Blob. */
export function httpBlob(config: AxiosRequestConfig): Promise<Blob> {
  return axiosInstance.request<Blob>({ ...config, responseType: 'blob' }).then((res) => res.data);
}
