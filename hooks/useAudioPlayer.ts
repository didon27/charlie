import { useCallback, useEffect, useRef } from 'react';
import {
  useAudioPlayer as useExpoAudioPlayer,
  setAudioModeAsync,
} from 'expo-audio';
import { PITCH_RATE } from '../constants/audio';

type UseAudioPlayerProps = {
  onPlaybackFinished: () => void;
};

export function useAudioPlayer({ onPlaybackFinished }: UseAudioPlayerProps) {
  const player = useExpoAudioPlayer(null);
  const onFinishedRef = useRef(onPlaybackFinished);
  onFinishedRef.current = onPlaybackFinished;

  useEffect(() => {
    if (!player) return;

    const subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (status.playing === false && status.currentTime > 0 && status.currentTime >= (status.duration - 0.1)) {
        onFinishedRef.current();
      }
    });

    return () => subscription.remove();
  }, [player]);

  const playRecording = useCallback(async (uri: string) => {
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      player.replace({ uri });
      player.shouldCorrectPitch = false;
      player.setPlaybackRate(PITCH_RATE);
      player.play();
    } catch (error) {
      console.error('Failed to play recording:', error);
      onFinishedRef.current();
    }
  }, [player]);

  return { playRecording };
}
