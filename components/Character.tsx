import React, { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Rive, { RiveRef, Fit } from 'rive-react-native';

import type { VoiceAppState } from '@/hooks/useVoiceDetection';

type CharacterProps = {
  appState: VoiceAppState;
};

const STATE_MACHINE_NAME = 'State Machine 1';

export function Character({ appState }: CharacterProps) {
  const riveRef = useRef<RiveRef>(null);
  const prevStateRef = useRef<VoiceAppState>('idle');

  useEffect(() => {
    const ref = riveRef.current;
    if (!ref) return;

    const prevState = prevStateRef.current;
    prevStateRef.current = appState;

    if (prevState === appState) return;

    switch (appState) {
      case 'idle':
        ref.setInputState(STATE_MACHINE_NAME, 'Hear', false);
        ref.setInputState(STATE_MACHINE_NAME, 'Talk', false);
        break;
      case 'listening':
        ref.setInputState(STATE_MACHINE_NAME, 'Hear', true);
        ref.setInputState(STATE_MACHINE_NAME, 'Talk', false);
        break;
      case 'playing':
        ref.setInputState(STATE_MACHINE_NAME, 'Hear', false);
        ref.setInputState(STATE_MACHINE_NAME, 'Talk', true);
        break;
      default: {
        const _exhaustive: never = appState;
        if (__DEV__) console.warn('[Rive] Unhandled state:', _exhaustive);
      }
    }
  }, [appState]);

  const handleStateChanged = useCallback((machine: string, state: string) => {
    if (__DEV__) console.log('[Rive State]', machine, '->', state);
  }, []);

  return (
    <View style={styles.container}>
      <Rive
        ref={riveRef}
        source={require('../assets/wave-hear-and-talk.riv')}
        stateMachineName={STATE_MACHINE_NAME}
        fit={Fit.Contain}
        style={styles.rive}
        autoplay={true}
        onStateChanged={handleStateChanged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rive: {
    width: '100%',
    height: '100%',
  },
});
