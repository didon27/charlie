import { useCallback, useRef } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { PITCH_RATE } from '../constants/audio';

type UseAudioPlayerProps = {
  onPlaybackFinished: () => void;
};

export function useAudioPlayer({ onPlaybackFinished }: UseAudioPlayerProps) {
  const onFinishedRef = useRef(onPlaybackFinished);
  onFinishedRef.current = onPlaybackFinished;
  const hasFinishedRef = useRef(false);

  const finish = useCallback(() => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    onFinishedRef.current();
  }, []);

  const playRecording = useCallback(async (uri: string) => {
    hasFinishedRef.current = false;

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound, status } = await Audio.Sound.createAsync(
        { uri },
        {
          rate: PITCH_RATE,
          shouldCorrectPitch: false,
          shouldPlay: true,
        },
      );

      // Fallback timeout based on duration
      const durationMs = (status as any).durationMillis ?? 5000;
      const playbackDuration = durationMs / PITCH_RATE;
      const timeoutId = setTimeout(() => {
        console.log('[Player] Timeout fallback — finishing playback');
        sound.unloadAsync().catch(() => {});
        finish();
      }, playbackDuration + 1000);

      sound.setOnPlaybackStatusUpdate((s: AVPlaybackStatus) => {
        if (s.isLoaded && s.didJustFinish) {
          clearTimeout(timeoutId);
          sound.unloadAsync().catch(() => {});
          finish();
        }
      });
    } catch (error) {
      console.error('Failed to play recording:', error);
      finish();
    }
  }, [finish]);

  return { playRecording };
}
