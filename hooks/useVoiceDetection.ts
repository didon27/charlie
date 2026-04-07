import { useCallback, useEffect, useRef, useState } from 'react';
import { METERING_THRESHOLD, SILENCE_DURATION } from '../constants/audio';

export type AppState = 'idle' | 'listening' | 'playing';

type UseVoiceDetectionProps = {
  metering: number;
  isRecording: boolean;
  onSilenceDetected: () => void;
};

export function useVoiceDetection({
  metering,
  isRecording,
  onSilenceDetected,
}: UseVoiceDetectionProps) {
  const [appState, setAppState] = useState<AppState>('idle');
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSilenceDetectedRef = useRef(onSilenceDetected);

  useEffect(() => {
    onSilenceDetectedRef.current = onSilenceDetected;
  }, [onSilenceDetected]);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const setPlaying = useCallback(() => {
    setAppState('playing');
  }, []);

  const setIdle = useCallback(() => {
    clearSilenceTimer();
    setAppState('idle');
  }, [clearSilenceTimer]);

  useEffect(() => {
    if (appState === 'playing' || !isRecording) return;

    const isVoice = metering > METERING_THRESHOLD;

    if (isVoice) {
      clearSilenceTimer();
      if (appState === 'idle') {
        setAppState('listening');
      }
    } else if (appState === 'listening') {
      if (!silenceTimerRef.current) {
        silenceTimerRef.current = setTimeout(() => {
          silenceTimerRef.current = null;
          setAppState('playing');
          onSilenceDetectedRef.current();
        }, SILENCE_DURATION);
      }
    }
  }, [metering, appState, isRecording, clearSilenceTimer]);

  useEffect(() => {
    return () => clearSilenceTimer();
  }, [clearSilenceTimer]);

  return {
    appState,
    setPlaying,
    setIdle,
  };
}
