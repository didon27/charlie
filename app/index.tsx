import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, AppState as RNAppState } from 'react-native';
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio';

import { COLORS } from '@/constants/colors';
import { Character } from '@/components/Character';
import { PermissionScreen } from '@/components/PermissionScreen';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { useVoiceDetection, type VoiceAppState } from '@/hooks/useVoiceDetection';

type PermissionState = 'loading' | 'granted' | 'denied' | 'denied-no-ask';

export default function MainScreen() {
  const [permission, setPermission] = useState<PermissionState>('loading');
  const hasStartedRef = useRef(false);
  const appStateRef = useRef<VoiceAppState>('idle');

  const { metering, isRecording, startRecording, stopRecording } =
    useAudioRecorder();

  const { appState, setIdle } = useVoiceDetection({
    metering,
    isRecording,
    onSilenceDetected: useCallback(async () => {
      const uri = await stopRecording();
      if (uri) {
        await playRecording(uri);
      } else {
        setIdle();
        await startRecording();
      }
    }, [stopRecording, startRecording]),
  });

  appStateRef.current = appState;

  const handlePlaybackFinished = useCallback(async () => {
    setIdle();
    hasStartedRef.current = false;
    await startRecording();
    hasStartedRef.current = true;
  }, [setIdle, startRecording]);

  const { playRecording } = useAudioPlayer({
    onPlaybackFinished: handlePlaybackFinished,
  });

  const startRecordingOnce = useCallback(async () => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    await startRecording();
  }, [startRecording]);

  const checkPermission = useCallback(async () => {
    const { status, canAskAgain } = await getRecordingPermissionsAsync();
    if (status === 'granted') {
      setPermission('granted');
    } else if (!canAskAgain) {
      setPermission('denied-no-ask');
    } else {
      setPermission('denied');
    }
  }, []);

  const requestPermission = useCallback(async () => {
    const { status, canAskAgain } = await requestRecordingPermissionsAsync();
    if (status === 'granted') {
      setPermission('granted');
    } else if (!canAskAgain) {
      setPermission('denied-no-ask');
    } else {
      setPermission('denied');
    }
  }, []);

  // Check permissions on mount
  useEffect(() => {
    checkPermission();
  }, [checkPermission]);

  // Start recording when permission is granted
  useEffect(() => {
    if (permission === 'granted') {
      startRecordingOnce();
    }
  }, [permission, startRecordingOnce]);

  // Re-check permission when returning from settings
  useEffect(() => {
    const subscription = RNAppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && permission !== 'granted') {
        checkPermission();
      }
    });
    return () => subscription.remove();
  }, [permission, checkPermission]);

  // Handle app background/foreground for recording
  useEffect(() => {
    if (permission !== 'granted') return;

    const subscription = RNAppState.addEventListener('change', (nextState) => {
      if (nextState === 'background') {
        hasStartedRef.current = false;
        stopRecording();
      } else if (nextState === 'active' && appStateRef.current !== 'playing') {
        setIdle();
        startRecordingOnce();
      }
    });
    return () => subscription.remove();
  }, [permission, stopRecording, startRecordingOnce, setIdle]);

  if (permission === 'loading') {
    return <View style={styles.container} />;
  }

  if (permission !== 'granted') {
    return (
      <PermissionScreen
        canAskAgain={permission === 'denied'}
        onRequestPermission={requestPermission}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Character appState={appState} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
