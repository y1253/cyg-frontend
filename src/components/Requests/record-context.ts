import { createContext, useContext } from 'react';
import type { FeatureType } from '@/api/featureRequests';

export type Phase = 'idle' | 'starting' | 'live';

export type RecordingInput = { type: FeatureType; summary?: string; details?: string };

export type RecordApi = {
  phase: Phase;
  /**
   * Shares THIS tab and records it with the microphone — no AI. Call it straight from the
   * click (the browser only shares a tab inside the user's gesture). Resolves to an error
   * message, or null once it records.
   */
  startRecording: (input: RecordingInput) => Promise<string | null>;
};

export const RecordCtx = createContext<RecordApi>({
  phase: 'idle',
  startRecording: () => Promise.resolve(null),
});

export const useStaffRecording = () => useContext(RecordCtx);
