import { useCallback, useEffect, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import { METERING_INTERVAL } from '../constants/audio';

type AudioRecorderState = {
  metering: number;
  isRecording: boolean;
  uri: string | null;
};

export function useAudioRecorder() {
  const [state, setState] = useState<AudioRecorderState>({
    metering: -160,
    isRecording: false,
    uri: null,
  });
  const recordingRef = useRef<Audio.Recording | null>(null);
  const meteringIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopMetering = useCallback(() => {
    if (meteringIntervalRef.current) {
      clearInterval(meteringIntervalRef.current);
      meteringIntervalRef.current = null;
    }
  }, []);

  const startMetering = useCallback(
    (recording: Audio.Recording) => {
      stopMetering();
      meteringIntervalRef.current = setInterval(async () => {
        try {
          const status = await recording.getStatusAsync();
          if (status.isRecording && status.metering !== undefined) {
            setState((prev) => ({ ...prev, metering: status.metering! }));
          }
        } catch {
          // Recording may have been stopped
        }
      }, METERING_INTERVAL);
    },
    [stopMetering],
  );

  const startRecording = useCallback(async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );

      recordingRef.current = recording;
      setState({ metering: -160, isRecording: true, uri: null });
      startMetering(recording);
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  }, [startMetering]);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    stopMetering();

    const recording = recordingRef.current;
    if (!recording) return null;

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      recordingRef.current = null;
      setState({ metering: -160, isRecording: false, uri });
      return uri;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      recordingRef.current = null;
      setState({ metering: -160, isRecording: false, uri: null });
      return null;
    }
  }, [stopMetering]);

  useEffect(() => {
    return () => {
      stopMetering();
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, [stopMetering]);

  return {
    metering: state.metering,
    isRecording: state.isRecording,
    uri: state.uri,
    startRecording,
    stopRecording,
  };
}
