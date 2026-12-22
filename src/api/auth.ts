import { ApiError, http } from './client';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'USER';
}

export interface LoginResponse {
  access_token: string;
  user: AuthUser;
}

/** The admin password was right; a code was emailed and `verifyLoginCode` finishes. */
export interface CodeRequired {
  requiresCode: true;
  challengeId: string;
  /** Masked recipient, e.g. `c***@cygfinance.com`. */
  sentTo: string;
}

/**
 * A login error that carries the server's own sentence.
 *
 * `ALREADY_SIGNED_IN` is the one that matters: one device per account, so a second
 * login is refused while another session is alive, and the person needs to be told
 * where (IP and since when) rather than "invalid credentials".
 */
export class LoginError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }

  get alreadySignedIn(): boolean {
    return this.code === 'ALREADY_SIGNED_IN';
  }
}

interface ErrorBody {
  message?: string | string[];
  code?: string;
  ip?: string | null;
  since?: string;
}

/**
 * A failed login call as a `LoginError` — only when the server answered; a network failure
 * (no answer) is rethrown as it is, as `fetch` rejected on those.
 */
function loginError(error: unknown, fallback: string): unknown {
  if (!(error instanceof ApiError) || error.status === 0) return error;
  const raw = error.body;
  const body = (raw && typeof raw === 'object' ? raw : {}) as ErrorBody;
  const status = error.status;
  if (body.code === 'ALREADY_SIGNED_IN') {
    const parts: string[] = [];
    if (body.ip) parts.push(`IP ${body.ip}`);
    if (body.since) {
      parts.push(
        `since ${new Date(body.since).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}`,
      );
    }
    const detail = parts.length ? ` (${parts.join(', ')})` : '';
    return new LoginError(
      `This account is already signed in on another device${detail}. ` +
        'Sign out there first, or ask an admin to sign it out.',
      status,
      body.code,
    );
  }
  const msg = Array.isArray(body.message) ? body.message[0] : body.message;
  return new LoginError(msg || fallback, status, body.code);
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResponse | CodeRequired> {
  try {
    return await http<LoginResponse | CodeRequired>({
      method: 'POST',
      url: '/api/auth/login',
      data: { email, password },
      anonymous: true,
    });
  } catch (e) {
    // A 401 here is a wrong password; keep that message generic.
    if (e instanceof ApiError && e.status === 401) throw new LoginError('Invalid email or password', 401);
    throw loginError(e, 'Sign in failed. Please try again.');
  }
}

export function isCodeRequired(r: LoginResponse | CodeRequired): r is CodeRequired {
  return (r as CodeRequired).requiresCode === true;
}

export async function verifyLoginCode(
  challengeId: string,
  code: string,
): Promise<LoginResponse> {
  try {
    return await http<LoginResponse>({
      method: 'POST',
      url: '/api/auth/login/verify',
      data: { challengeId, code },
      anonymous: true,
    });
  } catch (e) {
    throw loginError(e, 'That code is not right.');
  }
}

export async function resendLoginCode(challengeId: string): Promise<{ sentTo: string }> {
  try {
    return await http<{ sentTo: string }>({
      method: 'POST',
      url: '/api/auth/login/resend',
      data: { challengeId },
      anonymous: true,
    });
  } catch (e) {
    throw loginError(e, "Couldn't send a new code.");
  }
}

/**
 * Tell the server this session is over, so the account can sign in elsewhere at once
 * instead of waiting out the staleness window.
 *
 * `keepalive` because the callers navigate away immediately afterwards. Never awaited
 * and never throws: signing out locally must not depend on the network.
 */
export function serverLogout(token: string, reason: 'LOGOUT' | 'IDLE' = 'LOGOUT'): void {
  try {
    // fetch, not axios: `keepalive` must outlive the page, which axios cannot do.
    void fetch('/api/auth/logout', {
      method: 'POST',
      keepalive: true,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason }),
    }).catch(() => undefined);
  } catch {
    /* ignore */
  }
}

export interface FaceBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function faceLogin(
  email: string,
  imageBlob: Blob,
  /**
   * The face rectangle the browser's detector already found, as fractions of the
   * frame. The server uses it to crop before sending the photo on for
   * recognition; omitting it costs the crop, nothing else.
   */
  faceBox?: FaceBox,
): Promise<LoginResponse> {
  const form = new FormData();
  form.append('email', email);
  // Text fields before the file: busboy streams in order, so this keeps
  // file-time validation possible if it is ever wanted.
  if (faceBox) form.append('faceBox', JSON.stringify(faceBox));
  form.append('photo', imageBlob, 'capture.jpg');

  try {
    return await http<LoginResponse>({
      method: 'POST',
      url: '/api/auth/face-login',
      data: form,
      anonymous: true,
    });
  } catch (e) {
    throw loginError(e, 'Face not recognized');
  }
}
