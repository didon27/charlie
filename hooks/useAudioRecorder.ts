import { useCallback, useRef } from 'react';
import {
  useAudioRecorder as useExpoAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';
import { METERING_INTERVAL } from '../constants/audio';

export function useAudioRecorder() {
  const recorder = useExpoAudioRecorder(
    {
      ...RecordingPresets.HIGH_QUALITY,
      isMeteringEnabled: true,
    },
  );

  const recorderState = useAudioRecorderState(recorder, METERING_INTERVAL);
  const isRecordingRef = useRef(false);

  const startRecording = useCallback(async () => {
    if (isRecordingRef.current) return;

    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      // Small delay to let audio session fully switch
      await new Promise((resolve) => setTimeout(resolve, 300));

      await recorder.prepareToRecordAsync();
      recorder.record();
      isRecordingRef.current = true;
    } catch (error) {
      console.error('Failed to start recording:', error);
      isRecordingRef.current = false;
    }
  }, [recorder]);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!isRecordingRef.current) return null;

    try {
      await recorder.stop();
      isRecordingRef.current = false;
      return recorder.uri;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      isRecordingRef.current = false;
      return null;
    }
  }, [recorder]);

  return {
    metering: recorderState.metering ?? -160,
    isRecording: recorderState.isRecording,
    startRecording,
    stopRecording,
  };
}
