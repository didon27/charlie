import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, AppState as RNAppState } from 'react-native';
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio';
import { Character } from '../components/Character';
import { PermissionScreen } from '../components/PermissionScreen';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { useVoiceDetection } from '../hooks/useVoiceDetection';

type PermissionState = 'loading' | 'granted' | 'denied' | 'denied-no-ask';

export default function MainScreen() {
  const [permission, setPermission] = useState<PermissionState>('loading');
  const hasStartedRef = useRef(false);

  const { metering, isRecording, startRecording, stopRecording } =
    useAudioRecorder();

  const handlePlaybackFinished = useCallback(async () => {
    setIdle();
    hasStartedRef.current = false;
    await startRecording();
    hasStartedRef.current = true;
  }, [startRecording]);

  const { playRecording } = useAudioPlayer({
    onPlaybackFinished: handlePlaybackFinished,
  });

  const handleSilenceDetected = useCallback(async () => {
    const uri = await stopRecording();
    if (uri) {
      await playRecording(uri);
    } else {
      setIdle();
      await startRecording();
    }
  }, [stopRecording, playRecording, startRecording]);

  const { appState, setIdle } = useVoiceDetection({
    metering,
    isRecording,
    onSilenceDetected: handleSilenceDetected,
  });

  const startRecordingOnce = useCallback(async () => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    await startRecording();
  }, [startRecording]);

  const checkPermission = async () => {
    const { status, canAskAgain } = await getRecordingPermissionsAsync();
    if (status === 'granted') {
      setPermission('granted');
      await startRecordingOnce();
    } else if (!canAskAgain) {
      setPermission('denied-no-ask');
    } else {
      setPermission('denied');
    }
  };

  const requestPermission = async () => {
    const { status, canAskAgain } = await requestRecordingPermissionsAsync();
    if (status === 'granted') {
      setPermission('granted');
      await startRecordingOnce();
    } else if (!canAskAgain) {
      setPermission('denied-no-ask');
    } else {
      setPermission('denied');
    }
  };

  // Check permissions on mount
  useEffect(() => {
    checkPermission();
  }, []);

  // Re-check permission when returning from settings
  useEffect(() => {
    const subscription = RNAppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && permission !== 'granted') {
        checkPermission();
      }
    });
    return () => subscription.remove();
  }, [permission]);

  // Handle app background/foreground for recording
  useEffect(() => {
    if (permission !== 'granted') return;

    const subscription = RNAppState.addEventListener('change', (nextState) => {
      if (nextState === 'background') {
        hasStartedRef.current = false;
        stopRecording();
      } else if (nextState === 'active' && appState !== 'playing') {
        setIdle();
        startRecordingOnce();
      }
    });
    return () => subscription.remove();
  }, [permission, appState, stopRecording, startRecordingOnce, setIdle]);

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
    backgroundColor: '#d6e2ea',
  },
});
