/** The name of a getUserMedia failure ('' when it is not a DOMException-like error). */
export function cameraErrorName(err: unknown): string {
  if (err && typeof err === 'object' && 'name' in err) {
    const name = (err as { name: unknown }).name;
    return typeof name === 'string' ? name : '';
  }
  return '';
}

/**
 * A camera that is busy or still being released by the last stream. On Windows only
 * one program may hold a camera, and going Back / Continue quickly asks for it again
 * before the old stream has let go: these clear up by themselves within a second or two.
 */
export function isTransientCameraError(name: string): boolean {
  return name === 'NotReadableError' || name === 'AbortError' || name === 'TrackStartError';
}

/** A failure worth one more try with a plain `{ video: true }` (driver refused the size). */
export function shouldTryPlainConstraints(name: string): boolean {
  return isTransientCameraError(name) || name === 'OverconstrainedError';
}

export function cameraErrorMessage(name: string): string {
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access denied. Allow camera access in your browser settings, then try again.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera found on this device.';
    case 'NotReadableError':
    case 'AbortError':
    case 'TrackStartError':
      // By far the most likely failure in an office, and the one a generic
      // "denied" message sends people to entirely the wrong place for.
      return 'Camera is in use by another app (Zoom, Teams…). Close it and try again.';
    case 'NoMediaDevices':
      return "This browser can't use the camera here.";
    case 'Timeout':
      return "The camera didn't start. Try again.";
    case 'Ended':
      return 'The camera stopped. Try again.';
    default:
      return 'Could not start the camera. Try again.';
  }
}
