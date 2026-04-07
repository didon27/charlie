import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, AppState as RNAppState } from 'react-native';
import { Audio } from 'expo-av';
import { Character } from '../components/Character';
import { PermissionScreen } from '../components/PermissionScreen';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { useVoiceDetection } from '../hooks/useVoiceDetection';

type PermissionState = 'loading' | 'granted' | 'denied' | 'denied-no-ask';

export default function MainScreen() {
  const [permission, setPermission] = useState<PermissionState>('loading');

  const { metering, isRecording, startRecording, stopRecording } =
    useAudioRecorder();

  const handlePlaybackFinished = useCallback(async () => {
    setIdle();
    await startRecording();
  }, []);

  const { playRecording, cleanup: cleanupPlayer } = useAudioPlayer({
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

  const { appState, setPlaying, setIdle } = useVoiceDetection({
    metering,
    isRecording,
    onSilenceDetected: handleSilenceDetected,
  });

  const checkPermission = async () => {
    const { status, canAskAgain } = await Audio.getPermissionsAsync();
    if (status === 'granted') {
      setPermission('granted');
      await startRecording();
    } else if (!canAskAgain) {
      setPermission('denied-no-ask');
    } else {
      setPermission('denied');
    }
  };

  const requestPermission = async () => {
    const { status, canAskAgain } = await Audio.requestPermissionsAsync();
    if (status === 'granted') {
      setPermission('granted');
      await startRecording();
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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      cleanupPlayer();
    };
  }, []);

  // Handle app background/foreground for recording
  useEffect(() => {
    if (permission !== 'granted') return;

    const subscription = RNAppState.addEventListener('change', (nextState) => {
      if (nextState === 'background') {
        stopRecording();
      } else if (nextState === 'active' && appState !== 'playing') {
        setIdle();
        startRecording();
      }
    });
    return () => subscription.remove();
  }, [permission, appState, stopRecording, startRecording, setIdle]);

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
    backgroundColor: '#1A1A2E',
  },
});
