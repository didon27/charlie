import { useCallback, useEffect, useRef } from 'react';
import { AudioContext } from 'react-native-audio-api';

import { PITCH_RATE } from '@/constants/audio';

const PLAYBACK_END_BUFFER_MS = 200;

type UseAudioPlayerProps = {
  onPlaybackFinished: () => void;
};

export function useAudioPlayer({ onPlaybackFinished }: UseAudioPlayerProps) {
  const onFinishedRef = useRef(onPlaybackFinished);
  const contextRef = useRef<AudioContext | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasFinishedRef = useRef(false);

  useEffect(() => {
    onFinishedRef.current = onPlaybackFinished;
  }, [onPlaybackFinished]);

  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (contextRef.current) {
      contextRef.current.close().catch(() => {});
      contextRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    cleanup();
    onFinishedRef.current();
  }, [cleanup]);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  const playRecording = useCallback(async (uri: string) => {
    hasFinishedRef.current = false;
    cleanup();

    try {
      const audioContext = new AudioContext();
      contextRef.current = audioContext;

      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = PITCH_RATE;
      source.connect(audioContext.destination);
      source.start(audioContext.currentTime);

      const durationMs = (audioBuffer.duration / PITCH_RATE) * 1000;

      timeoutRef.current = setTimeout(() => {
        finish();
      }, durationMs + PLAYBACK_END_BUFFER_MS);
    } catch (error) {
      if (__DEV__) console.error('Failed to play recording:', error);
      finish();
    }
  }, [cleanup, finish]);

  return { playRecording };
}
