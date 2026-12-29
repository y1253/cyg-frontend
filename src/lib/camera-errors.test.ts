import { describe, expect, it } from 'vitest';
import {
  cameraErrorMessage,
  cameraErrorName,
  isTransientCameraError,
  shouldTryPlainConstraints,
} from './camera-errors';

describe('camera errors', () => {
  it('reads the name of a DOMException-like error', () => {
    expect(cameraErrorName(new DOMException('busy', 'NotReadableError'))).toBe('NotReadableError');
    expect(cameraErrorName('nope')).toBe('');
    expect(cameraErrorName(null)).toBe('');
  });

  it('retries only a busy camera', () => {
    expect(isTransientCameraError('NotReadableError')).toBe(true);
    expect(isTransientCameraError('AbortError')).toBe(true);
    expect(isTransientCameraError('NotAllowedError')).toBe(false);
    expect(isTransientCameraError('NotFoundError')).toBe(false);
  });

  it('falls back to plain constraints for busy or refused sizes', () => {
    expect(shouldTryPlainConstraints('OverconstrainedError')).toBe(true);
    expect(shouldTryPlainConstraints('NotReadableError')).toBe(true);
    expect(shouldTryPlainConstraints('NotAllowedError')).toBe(false);
  });

  it('says what to do', () => {
    expect(cameraErrorMessage('NotAllowedError')).toMatch(/denied/);
    expect(cameraErrorMessage('AbortError')).toMatch(/in use/);
    expect(cameraErrorMessage('Timeout')).toMatch(/didn't start/);
    expect(cameraErrorMessage('whatever')).toMatch(/Could not start/);
  });
});
