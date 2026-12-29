import { useCallback, useEffect, useRef, useState } from 'react';
import { AMBER, TEAL } from '../../lib/brand';
import {
  reasonMessage,
  type FrameMetrics,
  type PoseTarget,
} from '../../lib/faceQuality';
import { useFaceCaptureGate } from '@/hooks/users/useFaceCaptureGate';
import {
  cameraErrorMessage,
  cameraErrorName,
  isTransientCameraError,
  shouldTryPlainConstraints,
} from '@/lib/camera-errors';

/** How long to wait before offering a manual shutter as an escape hatch. */
const MANUAL_FALLBACK_MS = 8000;

interface Props {
  /** `metrics` is present only for an automatic capture. */
  onCapture: (blob: Blob, metrics?: FrameMetrics) => void;
  onError?: (msg: string) => void;
  /** Label for the manual button. */
  label?: string;
  autoStart?: boolean;
  /** 'auto' waits for a good frame and fires by itself; 'manual' needs a click. */
  mode?: 'manual' | 'auto';
  /** Which head position to require before firing, in auto mode. */
  pose?: PoseTarget;
  /** Yaw of the previous shot, so `turn-opposite` knows which way is 'other'. */
  referenceYaw?: number | null;
  /** Freeze the gate without tearing down the camera. */
  paused?: boolean;
  /** Dark login page vs light admin dialog. */
  theme?: 'login' | 'light';
  mirrored?: boolean;
}

const HD_VIDEO: MediaTrackConstraints = {
  facingMode: 'user',
  // 720p rather than 480p: at the gate's minimum face size this yields a
  // ~360px face instead of ~180px, which is thin for reliable matching.
  width: { ideal: 1280 },
  height: { ideal: 720 },
};

/** Waits between retries of a busy camera (one that is still being released, or held). */
const BUSY_RETRY_MS = [500, 1000, 2000];
/** From the stream arriving to the first picture with a size. */
const FIRST_FRAME_MS = 10_000;
/** getUserMedia itself, only when permission is already granted (no prompt to wait on). */
const GUM_TIMEOUT_MS = 12_000;

export function WebcamCapture({
  onCapture,
  onError,
  label = 'Capture',
  autoStart = true,
  mode = 'auto',
  pose = 'any',
  referenceYaw = null,
  paused = false,
  theme = 'login',
  mirrored = true,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const capturingRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** Shown over the video while the camera is being (re)started ("Camera busy — retrying…"). */
  const [notice, setNotice] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [showManual, setShowManual] = useState(mode === 'manual');

  const start = useCallback(() => {
    setError(null);
    setNotice(null);
    setReady(false);
    setAttempt((n) => n + 1);
  }, []);

  /**
   * Opens the camera, and keeps it open through the things that used to leave the
   * login page without one: a camera still busy (another app, or the last stream not
   * released yet — retried), a driver refusing 720p (plain fallback), a stream that
   * never shows a picture (watchdog, one restart), and a track that ends mid-way
   * (one restart). Each open is a numbered run, so a late answer of an older run only
   * stops its own tracks.
   */
  useEffect(() => {
    if (!autoStart) return;
    let cancelled = false;
    let run = 0;
    let stream: MediaStream | null = null;
    let detachMeta: (() => void) | null = null;
    let stallRestarts = 0;
    let endedRestarts = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    // Capture the node now: by cleanup time the ref may already point elsewhere.
    const video = videoRef.current;

    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
      return t;
    };
    const clear = (t: ReturnType<typeof setTimeout> | undefined) => {
      if (t === undefined) return;
      clearTimeout(t);
      timers.delete(t);
    };
    const wait = (ms: number) => new Promise<void>((resolve) => later(ms, resolve));

    const stopStream = () => {
      detachMeta?.();
      detachMeta = null;
      // Null the srcObject before stopping tracks, or Chrome can leave the camera
      // indicator lit after unmount.
      if (video) video.srcObject = null;
      stream?.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      stream = null;
      streamRef.current = null;
    };

    const fail = (name: string, err?: unknown) => {
      if (cancelled) return;
      console.warn('[camera] failed:', name || 'unknown', err instanceof Error ? err.message : '');
      stopStream();
      const message = cameraErrorMessage(name);
      setNotice(null);
      setReady(false);
      setError(message);
      onError?.(message);
    };

    /** Restart once on a stall or an ended track, then give up with that reason. */
    const restartOr = (reason: 'Timeout' | 'Ended') => {
      if (cancelled) return;
      console.warn('[camera]', reason === 'Timeout' ? 'no picture' : 'track ended');
      stopStream();
      setReady(false);
      const used = reason === 'Timeout' ? stallRestarts++ : endedRestarts++;
      if (used >= 1) {
        fail(reason);
        return;
      }
      setNotice(reason === 'Timeout' ? 'Restarting camera…' : 'Camera stopped — restarting…');
      void open();
    };

    const acquire = async (stale: () => boolean): Promise<MediaStream> => {
      let lastErr: unknown;
      for (let i = 0; i <= BUSY_RETRY_MS.length; i++) {
        try {
          return await navigator.mediaDevices.getUserMedia({ video: HD_VIDEO });
        } catch (err) {
          lastErr = err;
          const name = cameraErrorName(err);
          if (!isTransientCameraError(name) || i === BUSY_RETRY_MS.length || stale()) break;
          console.warn('[camera] busy, retrying:', name);
          setNotice('Camera busy — retrying…');
          await wait(BUSY_RETRY_MS[i]);
          if (stale()) throw err;
        }
      }
      if (!stale() && shouldTryPlainConstraints(cameraErrorName(lastErr))) {
        return navigator.mediaDevices.getUserMedia({ video: true });
      }
      throw lastErr;
    };

    const open = async () => {
      const myRun = ++run;
      const stale = () => cancelled || myRun !== run;

      if (!navigator.mediaDevices?.getUserMedia) {
        fail('NoMediaDevices');
        return;
      }

      // Time getUserMedia out only when nobody is deciding on a permission prompt.
      let granted = false;
      try {
        const p = await navigator.permissions?.query({ name: 'camera' as PermissionName });
        granted = p?.state === 'granted';
      } catch {
        // Firefox / older browsers do not know 'camera': no time limit then.
      }
      if (stale()) return;
      const gumTimer = granted
        ? later(GUM_TIMEOUT_MS, () => {
            if (!stale()) restartOr('Timeout');
          })
        : undefined;

      let s: MediaStream;
      try {
        s = await acquire(stale);
      } catch (err) {
        clear(gumTimer);
        if (!stale()) fail(cameraErrorName(err), err);
        return;
      }
      clear(gumTimer);
      if (stale()) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }

      stream = s;
      streamRef.current = s;
      setNotice(null);
      s.getVideoTracks().forEach((t) => {
        t.onended = () => {
          if (!stale()) restartOr('Ended');
        };
      });
      if (!video) return;
      video.srcObject = s;

      const frameTimer = later(FIRST_FRAME_MS, () => {
        if (!stale()) restartOr('Timeout');
      });
      // Wait for a picture with a size: until then videoWidth is 0, and capturing
      // silently produces a black frame at the fallback dimensions.
      const waitForSize = () => {
        if (stale()) return;
        if (video.videoWidth > 0) {
          clear(frameTimer);
          setNotice(null);
          setReady(true);
        } else {
          later(100, waitForSize);
        }
      };
      const onMeta = () => {
        detachMeta?.();
        detachMeta = null;
        if (stale()) return;
        void video.play().catch(() => undefined);
        waitForSize();
      };
      video.addEventListener('loadedmetadata', onMeta);
      detachMeta = () => video.removeEventListener('loadedmetadata', onMeta);
      // The event may already have fired before the listener went on.
      if (video.readyState >= 1) onMeta();
    };

    void open();

    return () => {
      cancelled = true;
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, attempt]);

  const capture = useCallback(
    (metrics?: FrameMetrics) => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    // toBlob is async; without this latch a double-click (or an auto-fire racing a
    // click) sends two requests.
    if (capturingRef.current) return;
    capturingRef.current = true;

    if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    // Drawn from the unmirrored video element, so the CSS mirror below is purely
    // cosmetic and never reaches the uploaded pixels.
    canvas.getContext('2d')?.drawImage(video, 0, 0);

    setFlash(true);
    setTimeout(() => setFlash(false), 240);

      canvas.toBlob(
        (blob) => {
          capturingRef.current = false;
          if (blob) onCapture(blob, metrics);
        },
        'image/jpeg',
        0.92,
      );
    },
    [onCapture],
  );

  const gateEnabled = mode === 'auto' && ready && !paused && !error;
  const gate = useFaceCaptureGate({
    videoRef,
    enabled: gateEnabled,
    pose,
    referenceYaw,
    onCapture: capture,
  });

  /**
   * The gate's latest reading, but only if it still describes what the camera is
   * showing now.
   *
   * The common way the manual button gets used is the 8s fallback appearing while
   * the gate is running perfectly well and simply being strict — so that press
   * should still carry a face box and get the server-side crop. When the detector
   * genuinely failed to load there are no metrics at all, and the upload falls
   * back to the whole frame.
   */
  const freshMetrics = () => {
    const m = gate.metrics;
    return m && performance.now() - m.at < 500 ? m : undefined;
  };

  // Offer the shutter if the gate cannot run, or is simply taking too long. This
  // is the universal escape hatch: too-strict thresholds, unusual lighting,
  // unusual faces, and whatever else was not anticipated.
  useEffect(() => {
    if (mode === 'manual' || gate.status === 'unsupported') {
      setShowManual(true);
      return;
    }
    setShowManual(false);
    const timer = setTimeout(() => setShowManual(true), MANUAL_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [mode, gate.status, pose]);

  const dark = theme === 'login';

  if (error) {
    return (
      <div
        style={{
          padding: 16,
          borderRadius: 8,
          background: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.2)',
          color: dark ? '#FCA5A5' : '#B91C1C',
          fontSize: 13,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {error}
        <button
          type="button"
          onClick={start}
          style={{
            alignSelf: 'center',
            background: 'transparent',
            border: `1px solid ${TEAL}`,
            color: TEAL,
            borderRadius: 8,
            padding: '7px 16px',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  const guidance =
    gate.status === 'loading'
      ? 'Starting face detection…'
      : gate.status === 'unsupported'
        ? 'Automatic capture unavailable — use the button below'
        : paused
          ? null
          : gate.reason
            ? reasonMessage(gate.reason, pose)
            : gate.streak > 0
              ? 'Hold still…'
              : null;

  // No face yet -> neutral, face present but gated -> amber, streak building -> teal.
  const ovalColor =
    gate.reason === null && gate.streak > 0
      ? TEAL
      : gate.reason && gate.reason !== 'no-face'
        ? AMBER
        : 'rgba(255,255,255,0.28)';

  const RADIUS = 46;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          borderRadius: 10,
          overflow: 'hidden',
          background: '#000',
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: '100%',
            display: 'block',
            borderRadius: 10,
            // Mirrored so turning your head feels natural; an unmirrored self-view
            // makes centring feel inverted and fights the left/right guidance.
            transform: mirrored ? 'scaleX(-1)' : undefined,
            opacity: paused ? 0.45 : 1,
            transition: 'opacity 0.2s',
          }}
        />

        {ready && mode === 'auto' && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            <ellipse
              cx="50"
              cy="50"
              rx="32"
              ry="42"
              fill="none"
              stroke={ovalColor}
              strokeWidth="0.7"
              vectorEffect="non-scaling-stroke"
              style={{ transition: 'stroke 0.25s' }}
            />
          </svg>
        )}

        {ready && mode === 'auto' && gate.progress > 0 && (
          <svg
            viewBox="0 0 100 100"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              transform: 'rotate(-90deg)',
            }}
          >
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              stroke={TEAL}
              strokeWidth="1.6"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - gate.progress)}
              style={{ transition: 'stroke-dashoffset 0.1s linear' }}
            />
          </svg>
        )}

        {ready && mode === 'manual' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              borderRadius: 10,
              border: `2px solid ${TEAL}`,
              boxShadow: 'inset 0 0 20px rgba(59,191,180,0.1)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: 2,
                background: `linear-gradient(90deg, transparent, ${TEAL}, transparent)`,
                animation: 'face-scan-line 2s ease-in-out infinite',
                top: '50%',
              }}
            />
          </div>
        )}

        {flash && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: '#fff',
              animation: 'face-capture-flash 240ms ease-out',
            }}
          />
        )}

        {!ready && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgba(255,255,255,0.4)',
              fontSize: 13,
            }}
          >
            {notice ?? 'Starting camera…'}
          </div>
        )}

        {guidance && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 10,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                background: 'rgba(11,28,44,0.72)',
                color: '#EDF2F7',
                fontSize: 12.5,
                padding: '5px 12px',
                borderRadius: 999,
                backdropFilter: 'blur(4px)',
              }}
            >
              {guidance}
            </span>
          </div>
        )}
      </div>

      {showManual && (
        <button
          type="button"
          disabled={!ready || paused}
          onClick={() => capture(freshMetrics())}
          style={{
            width: '100%',
            background: ready && !paused ? TEAL : 'rgba(59,191,180,0.3)',
            color: '#0B1C2C',
            border: 'none',
            borderRadius: 9,
            padding: '13px 20px',
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 14,
            fontWeight: 500,
            cursor: ready && !paused ? 'pointer' : 'not-allowed',
            transition: 'background 0.2s, transform 0.12s',
          }}
        >
          {mode === 'auto' ? 'Capture now' : label}
        </button>
      )}
    </div>
  );
}
