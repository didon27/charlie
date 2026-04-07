import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Rive, { RiveRef, Fit } from 'rive-react-native';
import type { AppState } from '../hooks/useVoiceDetection';

type CharacterProps = {
  appState: AppState;
};

const STATE_MACHINE_NAME = 'State Machine 1';

export function Character({ appState }: CharacterProps) {
  const riveRef = useRef<RiveRef>(null);
  const prevStateRef = useRef<AppState>('idle');

  useEffect(() => {
    const ref = riveRef.current;
    if (!ref) return;

    const prevState = prevStateRef.current;
    prevStateRef.current = appState;

    if (prevState === appState) return;

    console.log('[Rive] Switching from', prevState, 'to', appState);

    switch (appState) {
      case 'idle':
        ref.fireState(STATE_MACHINE_NAME, 'idle');
        break;
      case 'listening':
        ref.fireState(STATE_MACHINE_NAME, 'Hear');
        break;
      case 'playing':
        ref.fireState(STATE_MACHINE_NAME, 'Talk');
        break;
    }
  }, [appState]);

  return (
    <View style={styles.container}>
      <Rive
        ref={riveRef}
        source={require('../assets/wave-hear-and-talk.riv')}
        stateMachineName={STATE_MACHINE_NAME}
        fit={Fit.Contain}
        style={styles.rive}
        autoplay={true}
        onStateChanged={(stateMachineName, stateName) => {
          console.log('[Rive State]', stateMachineName, '->', stateName);
        }}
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
