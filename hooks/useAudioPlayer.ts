import { useCallback, useRef } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { PITCH_RATE } from '../constants/audio';

type UseAudioPlayerProps = {
  onPlaybackFinished: () => void;
};

export function useAudioPlayer({ onPlaybackFinished }: UseAudioPlayerProps) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const onFinishedRef = useRef(onPlaybackFinished);
  onFinishedRef.current = onPlaybackFinished;

  const playRecording = useCallback(async (uri: string) => {
    try {
      // Switch audio mode for playback (iOS needs allowsRecordingIOS: false)
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        {
          rate: PITCH_RATE,
          shouldCorrectPitch: false,
          shouldPlay: true,
        },
      );

      soundRef.current = sound;

      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync().catch(() => {});
          soundRef.current = null;
          onFinishedRef.current();
        }
      });
    } catch (error) {
      console.error('Failed to play recording:', error);
      onFinishedRef.current();
    }
  }, []);

  const cleanup = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
    }
  }, []);

  return { playRecording, cleanup };
}
