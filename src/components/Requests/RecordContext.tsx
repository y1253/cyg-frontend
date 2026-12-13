import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Mic, MicOff, Square } from 'lucide-react';
import type { FeatureType } from '@/api/featureRequests';
import { startStaffRecording, stopStaffRecording } from '@/api/staffRequests';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { STAFF_REQUESTS_KEY } from '@/hooks/useStaffRequests';
import { RecordingSocket } from '@/lib/recording-socket';

type Phase = 'idle' | 'starting' | 'live';

export type RecordingInput = { type: FeatureType; summary?: string; details?: string };

type RecordApi = {
  phase: Phase;
  /**
   * Shares THIS tab and records it with the microphone — no AI. Call it straight from the
   * click (the browser only shares a tab inside the user's gesture). Resolves to an error
   * message, or null once it records.
   */
  startRecording: (input: RecordingInput) => Promise<string | null>;
};

const RecordCtx = createContext<RecordApi>({
  phase: 'idle',
  startRecording: () => Promise.resolve(null),
});

// eslint-disable-next-line react-refresh/only-export-components
export const useStaffRecording = () => useContext(RecordCtx);

const RECORD_SLICE_MS = 2000;

type Session = {
  id: number;
  socket: RecordingSocket;
  screen: MediaStream;
  mic: MediaStream;
  audioCtx: AudioContext;
  recorder: MediaRecorder | null;
  /** Recording chunks go up in order. */
  sendQueue: Promise<void>;
  ending: boolean;
};

function pickMime(): string | undefined {
  const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  return types.find((t) => MediaRecorder.isTypeSupported(t));
}

/**
 * THIS tab and the microphone. `getDisplayMedia` must be the first await of the click (the
 * browser needs the gesture); a window or a whole screen is refused. The internal app records
 * the browser's microphone only — there is no phone line for this.
 */
async function captureTab(): Promise<{ screen: MediaStream; track: MediaStreamTrack; mic: MediaStream }> {
  let screen: MediaStream;
  try {
    screen = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 15, cursor: 'always' } as MediaTrackConstraints,
      audio: false,
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude',
      monitorTypeSurfaces: 'exclude',
    } as DisplayMediaStreamOptions);
  } catch {
    throw new Error('Sharing was cancelled.');
  }
  const track = screen.getVideoTracks()[0];
  const surface = (track.getSettings() as { displaySurface?: string }).displaySurface;
  if (surface && surface !== 'browser') {
    screen.getTracks().forEach((t) => t.stop());
    throw new Error('Please share this browser tab (not a window or your whole screen).');
  }
  try {
    const mic = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    return { screen, track, mic };
  } catch {
    screen.getTracks().forEach((t) => t.stop());
    throw new Error('Allow the microphone so we can hear you explain it.');
  }
}

/**
 * 2026-12-13: the staff bug button's SCREEN RECORDING — the internal twin of the customer
 * site's `LiveContext`, recording only (no AI agent, no phone). It shares this tab and the
 * microphone, records them with `MediaRecorder` and sends 2 s webm chunks, in order, over
 * `/api/live/ws` — a socket opened only while recording. When it stops, the server makes the
 * video and writes the request(s) up; they appear under Building together.
 */
export function RecordProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<Phase>('idle');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const session = useRef<Session | null>(null);

  /** Ends the recording here: flush the last chunks, then release the tab, mic and socket. */
  const finish = useCallback(
    async (tellServer: boolean, message = 'Thanks — we’re writing up your request. Follow it under Building together.') => {
      const s = session.current;
      if (!s || s.ending) return;
      s.ending = true;
      if (tellServer) {
        s.socket.send({ type: 'stop', sessionId: s.id });
        if (token) void stopStaffRecording(token, s.id);
      }
      const rec = s.recorder;
      if (rec && rec.state !== 'inactive') {
        await new Promise<void>((resolve) => {
          rec.addEventListener('stop', () => resolve(), { once: true });
          rec.stop();
        });
      }
      await s.sendQueue;
      s.socket.send({ type: 'rec-end', sessionId: s.id });
      s.screen.getTracks().forEach((t) => t.stop());
      s.mic.getTracks().forEach((t) => t.stop());
      void s.audioCtx.close();
      // Every chunk is on the wire before the socket goes (the server ends a recording whose
      // socket closed — after `rec-end`, so nothing is lost).
      void s.socket.closeWhenFlushed();
      session.current = null;
      setPhase('idle');
      setStartedAt(null);
      setNotice(message);
      setTimeout(() => setNotice(null), 6000);
      setTimeout(() => void queryClient.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }), 1500);
    },
    [token, queryClient],
  );

  // Leaving the app (sign-out) ends a running recording — on unmount only.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);
  useEffect(() => () => void finishRef.current(true), []);

  // A reload would lose the recording: warn while one runs.
  useEffect(() => {
    if (phase !== 'live') return;
    const onLeave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Leaving this page ends the screen recording.';
    };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [phase]);

  const startRecording = useCallback(
    async (input: RecordingInput): Promise<string | null> => {
      if (!token) return 'You are signed out.';
      if (session.current) return 'A recording is already running — stop it first.';
      if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined')
        return 'Your browser cannot share its tab. Use Chrome or Edge on a computer.';
      setPhase('starting');
      let captured: Awaited<ReturnType<typeof captureTab>> | null = null;
      let socket: RecordingSocket | null = null;
      try {
        // Must be the first await of the click (the browser needs the gesture).
        captured = await captureTab();
        socket = await RecordingSocket.connect(token);
        const { sessionId } = await startStaffRecording(token, input);
        const s: Session = {
          id: sessionId,
          socket,
          screen: captured.screen,
          mic: captured.mic,
          audioCtx: new AudioContext(),
          recorder: null,
          sendQueue: Promise.resolve(),
          ending: false,
        };
        session.current = s;
        // The browser's own "Stop sharing" ends it too.
        captured.track.addEventListener('ended', () => void finish(true));
        // The server ended it (the time limit) or the socket dropped.
        socket.onEnded((reason) =>
          void finish(
            false,
            reason === 'closed'
              ? 'The connection dropped — what was recorded so far is being written up.'
              : undefined,
          ),
        );
        const mix = s.audioCtx.createMediaStreamDestination();
        s.audioCtx.createMediaStreamSource(captured.mic).connect(mix);
        const mimeType = pickMime();
        const rec = new MediaRecorder(new MediaStream([captured.track, ...mix.stream.getAudioTracks()]), {
          mimeType,
          videoBitsPerSecond: 1_200_000,
        });
        rec.ondataavailable = (e) => {
          if (!e.data.size) return;
          s.sendQueue = s.sendQueue.then(async () => {
            s.socket.sendBinary(await e.data.arrayBuffer());
          });
        };
        socket.send({ type: 'rec-start', sessionId: s.id, mime: mimeType ?? '' });
        rec.start(RECORD_SLICE_MS);
        s.recorder = rec;
        setMuted(false);
        setStartedAt(Date.now());
        setPhase('live');
        return null;
      } catch (err) {
        captured?.screen.getTracks().forEach((t) => t.stop());
        captured?.mic.getTracks().forEach((t) => t.stop());
        socket?.close();
        session.current = null;
        setPhase('idle');
        return err instanceof Error ? err.message : String(err);
      }
    },
    [token, finish],
  );

  const toggleMute = useCallback(() => {
    const s = session.current;
    if (!s) return;
    const next = !muted;
    s.mic.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  }, [muted]);

  const api = useMemo<RecordApi>(() => ({ phase, startRecording }), [phase, startRecording]);

  return (
    <RecordCtx.Provider value={api}>
      {children}
      <RecordingOverlay
        live={phase === 'live'}
        startedAt={startedAt}
        muted={muted}
        onMute={toggleMute}
        onStop={() => void finish(true)}
        notice={notice}
      />
    </RecordCtx.Provider>
  );
}

function elapsed(since: number): string {
  const s = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** The red ring around the window while recording, the bar on top (time, mute, Stop), the notice after. */
function RecordingOverlay({
  live,
  startedAt,
  muted,
  onMute,
  onStop,
  notice,
}: {
  live: boolean;
  startedAt: number | null;
  muted: boolean;
  onMute: () => void;
  onStop: () => void;
  notice: string | null;
}) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [live]);

  if (!live && !notice) return null;
  return createPortal(
    <div>
      {live && (
        <>
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 z-[9998] rounded-[10px] border-4 border-red-500 shadow-[inset_0_0_24px_rgba(239,68,68,0.45)] motion-safe:animate-pulse"
          />
          <div className="fixed top-2 left-1/2 z-[9999] flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 py-1.5 pr-1.5 pl-3.5 text-sm text-white shadow-xl ring-2 ring-red-500">
            <span className="size-2.5 rounded-full bg-red-500 motion-safe:animate-pulse" />
            <span className="hidden font-medium sm:inline">Recording your screen</span>
            {startedAt && <span className="tabular-nums text-white/70">{elapsed(startedAt)}</span>}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onMute}
              className="h-7 rounded-full px-2 text-white hover:bg-white/10 hover:text-white"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <MicOff className="size-4 text-red-300" /> : <Mic className="size-4" />}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onStop}
              className="h-7 gap-1 rounded-full bg-red-500 px-3 text-white hover:bg-red-600"
            >
              <Square className="size-3 fill-current" /> Stop
            </Button>
          </div>
        </>
      )}
      {!live && notice && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[9999] flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-xl"
        >
          <CheckCircle2 className="size-4 text-teal-300" /> {notice}
        </div>
      )}
    </div>,
    document.body,
  );
}
