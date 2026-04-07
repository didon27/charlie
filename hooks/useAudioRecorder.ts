import { useCallback, useEffect, useRef } from 'react';
import {
  useAudioRecorder as useExpoAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';

import { METERING_INTERVAL } from '@/constants/audio';

const AUDIO_SESSION_SETTLE_MS = 300;

export function useAudioRecorder() {
  const recorder = useExpoAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });

  const recorderState = useAudioRecorderState(recorder, METERING_INTERVAL);
  const isRecordingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const startRecording = useCallback(async () => {
    if (isRecordingRef.current) return;

    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;

    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await new Promise<void>((resolve) => {
        const id = setTimeout(resolve, AUDIO_SESSION_SETTLE_MS);
        abort.signal.addEventListener('abort', () => clearTimeout(id));
      });

      if (abort.signal.aborted) return;

      await recorder.prepareToRecordAsync();
      recorder.record();
      isRecordingRef.current = true;
    } catch (error) {
      if (__DEV__) console.error('Failed to start recording:', error);
      isRecordingRef.current = false;
    }
  }, [recorder]);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!isRecordingRef.current) return null;

    abortRef.current?.abort();

    try {
      await recorder.stop();
      isRecordingRef.current = false;
      return recorder.uri;
    } catch (error) {
      if (__DEV__) console.error('Failed to stop recording:', error);
      isRecordingRef.current = false;
      return null;
    }
  }, [recorder]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (isRecordingRef.current) {
        recorder.stop().catch(() => {});
        isRecordingRef.current = false;
      }
    };
  }, [recorder]);

  return {
    metering: recorderState.metering ?? -160,
    isRecording: recorderState.isRecording,
    startRecording,
    stopRecording,
  };
}
