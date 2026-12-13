/**
 * 2026-12-13: the staff screen recording's socket to the internal API (`/api/live/ws`),
 * opened only while a recording runs (the customer site keeps its own open all day; nothing
 * else rides on this one). The first frame says who we are (`{type: 'auth', token}` — a
 * browser cannot set headers on a websocket, and a token in the URL would land in nginx's
 * log); the server answers `{type: 'ready'}`. No reconnect: a socket that drops ends the
 * recording on the server, so there is nothing to reconnect to.
 */
export type RecordingMessage = { type: string } & Record<string, unknown>;

/** How long the server has to answer `ready`. */
const READY_TIMEOUT_MS = 10_000;
/** How long `closeWhenFlushed` waits for the last chunks to leave. */
const FLUSH_TIMEOUT_MS = 60_000;

export class RecordingSocket {
  private ended: ((reason: 'server' | 'closed') => void) | null = null;
  private closing = false;

  private readonly ws: WebSocket;

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') return;
      let msg: RecordingMessage;
      try {
        msg = JSON.parse(e.data) as RecordingMessage;
      } catch {
        return;
      }
      if (msg.type === 'ended') this.ended?.('server');
    };
    ws.onclose = () => {
      if (!this.closing) this.ended?.('closed');
    };
  }

  /** Opens the socket and resolves once the server accepted the sign-in. */
  static connect(token: string): Promise<RecordingSocket> {
    return new Promise((resolve, reject) => {
      const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/live/ws`;
      const ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';
      const fail = (message: string) => {
        clearTimeout(timer);
        ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
        try {
          ws.close();
        } catch {
          // already closed
        }
        reject(new Error(message));
      };
      const timer = setTimeout(
        () => fail('Could not reach the server — try again in a moment.'),
        READY_TIMEOUT_MS,
      );
      ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token }));
      ws.onerror = () => fail('Could not reach the server — try again in a moment.');
      ws.onclose = () => fail('The server refused the recording — sign in again.');
      ws.onmessage = (e) => {
        if (typeof e.data !== 'string') return;
        try {
          if ((JSON.parse(e.data) as RecordingMessage).type !== 'ready') return;
        } catch {
          return;
        }
        clearTimeout(timer);
        ws.onerror = null;
        resolve(new RecordingSocket(ws));
      };
    });
  }

  /** The server ended the recording, or the socket dropped. */
  onEnded(listener: (reason: 'server' | 'closed') => void): void {
    this.ended = listener;
  }

  send(msg: RecordingMessage): boolean {
    if (this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(msg));
    return true;
  }

  sendBinary(data: ArrayBuffer): boolean {
    if (this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(data);
    return true;
  }

  /** Closes once every queued chunk has left the browser (bounded). */
  async closeWhenFlushed(): Promise<void> {
    this.closing = true;
    const until = Date.now() + FLUSH_TIMEOUT_MS;
    while (this.ws.readyState === WebSocket.OPEN && this.ws.bufferedAmount > 0 && Date.now() < until)
      await new Promise((r) => setTimeout(r, 200));
    this.close();
  }

  close(): void {
    this.closing = true;
    try {
      this.ws.close();
    } catch {
      // already closed
    }
  }
}
