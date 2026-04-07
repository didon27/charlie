# Talking Tom Repeater — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an Expo app where a Rive-animated character automatically listens to the user's voice, records it, and plays it back with a higher pitch — like Talking Tom.

**Architecture:** Single-screen Expo Router app. Continuous "hot" recording with metering polling detects voice. State machine (idle → listening → playing) drives both audio pipeline and Rive animations. Three custom hooks isolate audio recording, voice detection, and playback concerns.

**Tech Stack:** Expo SDK 53, Expo Router, expo-av, rive-react-native, TypeScript

---

## File Structure

| File | Responsibility |
|------|---------------|
| `app/_layout.tsx` | Root layout, status bar config |
| `app/index.tsx` | Main screen — permission gate, hook orchestration, state flow |
| `components/Character.tsx` | Rive component, animation state transitions |
| `components/PermissionScreen.tsx` | Custom microphone permission UI |
| `hooks/useAudioRecorder.ts` | Audio.Recording lifecycle, metering polling |
| `hooks/useAudioPlayer.ts` | Audio.Sound playback with pitch shift |
| `hooks/useVoiceDetection.ts` | State machine driven by metering values |
| `constants/audio.ts` | Thresholds, timeouts, pitch rate constants |

---

## Task 1: Scaffold Expo Project

**Files:**
- Create: `talking-tom/` (entire project scaffold)
- Modify: `metro.config.js` (add `.riv` asset extension)
- Create: `assets/wave-hear-and-talk.riv` (copy from Downloads)

- [ ] **Step 1: Create Expo project**

```bash
cd /Users/vadimbozovskij/projects/charlie
npx create-expo-app@latest talking-tom --template blank-typescript
```

- [ ] **Step 2: Install dependencies**

```bash
cd /Users/vadimbozovskij/projects/charlie/talking-tom
npx expo install expo-av rive-react-native expo-linking
npm install @expo/vector-icons
```

- [ ] **Step 3: Configure metro for .riv files**

Create/modify `metro.config.js`:

```js
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('riv');

module.exports = config;
```

- [ ] **Step 4: Copy Rive asset**

```bash
mkdir -p /Users/vadimbozovskij/projects/charlie/talking-tom/assets
cp /Users/vadimbozovskij/Downloads/5628-11215-wave-hear-and-talk.riv /Users/vadimbozovskij/projects/charlie/talking-tom/assets/wave-hear-and-talk.riv
```

- [ ] **Step 5: Create directory structure**

```bash
cd /Users/vadimbozovskij/projects/charlie/talking-tom
mkdir -p components hooks constants
```

- [ ] **Step 6: Verify project runs**

```bash
cd /Users/vadimbozovskij/projects/charlie/talking-tom
npx expo start
```

Expected: Expo dev server starts, default screen loads in simulator/device.

- [ ] **Step 7: Commit**

```bash
cd /Users/vadimbozovskij/projects/charlie/talking-tom
git init
git add -A
git commit -m "chore: scaffold Expo project with dependencies"
```

---

## Task 2: Audio Constants

**Files:**
- Create: `constants/audio.ts`

- [ ] **Step 1: Create constants file**

Write `constants/audio.ts`:

```ts
export const METERING_THRESHOLD = -30; // dB, voice detection threshold
export const SILENCE_DURATION = 1000; // ms, silence before stopping recording
export const PITCH_RATE = 1.5; // playback speed/pitch multiplier
export const METERING_INTERVAL = 100; // ms, metering polling interval
```

- [ ] **Step 2: Commit**

```bash
git add constants/audio.ts
git commit -m "feat: add audio constants"
```

---

## Task 3: useAudioRecorder Hook

**Files:**
- Create: `hooks/useAudioRecorder.ts`

- [ ] **Step 1: Implement the hook**

Write `hooks/useAudioRecorder.ts`:

```ts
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/vadimbozovskij/projects/charlie/talking-tom
npx tsc --noEmit --strict hooks/useAudioRecorder.ts 2>&1 || npx expo export --platform web --dev 2>&1 | head -20
```

- [ ] **Step 3: Commit**

```bash
git add hooks/useAudioRecorder.ts
git commit -m "feat: add useAudioRecorder hook with metering"
```

---

## Task 4: useVoiceDetection Hook

**Files:**
- Create: `hooks/useVoiceDetection.ts`

- [ ] **Step 1: Implement the hook**

Write `hooks/useVoiceDetection.ts`:

```ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { METERING_THRESHOLD, SILENCE_DURATION } from '../constants/audio';

export type AppState = 'idle' | 'listening' | 'playing';

type UseVoiceDetectionProps = {
  metering: number;
  isRecording: boolean;
  onSilenceDetected: () => void;
};

export function useVoiceDetection({
  metering,
  isRecording,
  onSilenceDetected,
}: UseVoiceDetectionProps) {
  const [appState, setAppState] = useState<AppState>('idle');
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSilenceDetectedRef = useRef(onSilenceDetected);

  useEffect(() => {
    onSilenceDetectedRef.current = onSilenceDetected;
  }, [onSilenceDetected]);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const setPlaying = useCallback(() => {
    setAppState('playing');
  }, []);

  const setIdle = useCallback(() => {
    clearSilenceTimer();
    setAppState('idle');
  }, [clearSilenceTimer]);

  useEffect(() => {
    if (appState === 'playing' || !isRecording) return;

    const isVoice = metering > METERING_THRESHOLD;

    if (isVoice) {
      clearSilenceTimer();
      if (appState === 'idle') {
        setAppState('listening');
      }
    } else if (appState === 'listening') {
      if (!silenceTimerRef.current) {
        silenceTimerRef.current = setTimeout(() => {
          silenceTimerRef.current = null;
          setAppState('playing');
          onSilenceDetectedRef.current();
        }, SILENCE_DURATION);
      }
    }
  }, [metering, appState, isRecording, clearSilenceTimer]);

  useEffect(() => {
    return () => clearSilenceTimer();
  }, [clearSilenceTimer]);

  return {
    appState,
    setPlaying,
    setIdle,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add hooks/useVoiceDetection.ts
git commit -m "feat: add useVoiceDetection state machine hook"
```

---

## Task 5: useAudioPlayer Hook

**Files:**
- Create: `hooks/useAudioPlayer.ts`

- [ ] **Step 1: Implement the hook**

Write `hooks/useAudioPlayer.ts`:

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add hooks/useAudioPlayer.ts
git commit -m "feat: add useAudioPlayer hook with pitch shift"
```

---

## Task 6: PermissionScreen Component

**Files:**
- Create: `components/PermissionScreen.tsx`

- [ ] **Step 1: Implement the component**

Write `components/PermissionScreen.tsx`:

```tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type PermissionScreenProps = {
  canAskAgain: boolean;
  onRequestPermission: () => void;
};

export function PermissionScreen({
  canAskAgain,
  onRequestPermission,
}: PermissionScreenProps) {
  return (
    <View style={styles.container}>
      <Ionicons name="mic-outline" size={80} color="#6C63FF" />
      <Text style={styles.title}>Microphone Access</Text>
      <Text style={styles.description}>
        {canAskAgain
          ? 'The app needs microphone access to record your voice and play it back.'
          : 'Microphone access was denied. Please enable it in your device settings to use this app.'}
      </Text>
      <TouchableOpacity
        style={styles.button}
        onPress={canAskAgain ? onRequestPermission : () => Linking.openSettings()}
      >
        <Text style={styles.buttonText}>
          {canAskAgain ? 'Allow Microphone' : 'Open Settings'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A2E',
    paddingHorizontal: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 24,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#B0B0C0',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#6C63FF',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
```

- [ ] **Step 2: Commit**

```bash
git add components/PermissionScreen.tsx
git commit -m "feat: add PermissionScreen component"
```

---

## Task 7: Character Component

**Files:**
- Create: `components/Character.tsx`

- [ ] **Step 1: Implement the component**

Write `components/Character.tsx`:

```tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add components/Character.tsx
git commit -m "feat: add Character component with Rive state machine"
```

---

## Task 8: Root Layout

**Files:**
- Create: `app/_layout.tsx`

- [ ] **Step 1: Implement root layout**

Write `app/_layout.tsx`:

```tsx
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/_layout.tsx
git commit -m "feat: add root layout with hidden header"
```

---

## Task 9: Main Screen — Orchestration

**Files:**
- Create: `app/index.tsx`

- [ ] **Step 1: Implement the main screen**

Write `app/index.tsx`:

```tsx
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

  // Check permissions on mount
  useEffect(() => {
    checkPermission();
  }, []);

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
```

- [ ] **Step 2: Commit**

```bash
git add app/index.tsx
git commit -m "feat: add main screen with full voice repeater flow"
```

---

## Task 10: Rive State Machine Input Discovery & Fix

The Rive file's state machine inputs (trigger names, boolean inputs) may differ from what we assumed. This task verifies and fixes the Character component.

**Files:**
- Modify: `components/Character.tsx` (if needed)

- [ ] **Step 1: Add onStateChanged logging to Character**

Temporarily add logging to discover actual state names:

```tsx
<Rive
  ref={riveRef}
  source={require('../assets/wave-hear-and-talk.riv')}
  stateMachineName={STATE_MACHINE_NAME}
  fit={Fit.Contain}
  style={styles.rive}
  autoplay={true}
  onStateChanged={(stateMachineName, stateName) => {
    console.log('[Rive]', stateMachineName, stateName);
  }}
/>
```

- [ ] **Step 2: Run the app, observe logs**

```bash
cd /Users/vadimbozovskij/projects/charlie/talking-tom
npx expo start
```

Open on device/simulator. Speak into microphone. Watch Metro console for `[Rive]` log lines. Note the actual state/input names.

- [ ] **Step 3: Adjust fireState calls if needed**

Update the `switch` statement in `Character.tsx` to use the correct input names discovered in Step 2. The .riv file has these known strings: `idle`, `wave`, `Hear`, `Talk`, `hands_hear_start`, `hands_hear_stop`. Try both `fireState` (for triggers) and `setInputState` (for booleans) depending on the input type.

- [ ] **Step 4: Remove debug logging, commit**

Remove the `onStateChanged` console.log. Commit:

```bash
git add components/Character.tsx
git commit -m "fix: correct Rive state machine inputs"
```

---

## Task 11: End-to-End Testing & Polish

- [ ] **Step 1: Test the full flow on device**

Run on a physical device (microphone doesn't work in simulator):

```bash
cd /Users/vadimbozovskij/projects/charlie/talking-tom
npx expo start
```

Test checklist:
1. App opens → permission screen shows
2. Tap "Allow" → system dialog → grant
3. Character idle animation plays
4. Speak → character transitions to Hear
5. Stop speaking → after ~1s → character transitions to Talk, audio plays back higher pitch
6. Playback finishes → character returns to idle
7. Repeat cycle works multiple times
8. Background/foreground → recording restarts correctly

- [ ] **Step 2: Fix any issues found**

Address issues from testing. Common fixes:
- Adjust `METERING_THRESHOLD` if voice detection is too sensitive/insensitive
- Adjust `PITCH_RATE` for desired chipmunk effect
- Fix any iOS audio mode switching issues

- [ ] **Step 3: Commit fixes**

```bash
git add -A
git commit -m "fix: polish after end-to-end testing"
```

---

## Task 12: README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README**

Write `README.md`:

```markdown
# Talking Tom Repeater

Expo React Native app — a "repeater" screen like Talking Tom. A Rive-animated character listens to your voice, records it, and plays it back with a higher pitch. Fully automatic — no buttons.

## How It Works

1. App opens → character waits in idle state
2. Start speaking → character listens and records your voice
3. Stop speaking → after ~1 second of silence, character plays back the recording with a higher pitch (chipmunk effect)
4. After playback → returns to idle and waits again

## Key Decisions

- **Continuous "hot" recording** — recording starts immediately and runs continuously. This prevents losing the beginning of a phrase (vs. starting recording only when voice is detected).
- **expo-av for everything** — recording with metering, playback with rate/pitch. Stays within Expo ecosystem, no prebuild needed, no external services.
- **Pitch via playback rate** — `rate: 1.5` with `shouldCorrectPitch: false` raises pitch proportionally with speed, creating a natural chipmunk effect.
- **Metering-based voice detection** — polling `getStatusAsync()` every 100ms for dB levels. Simple, reliable, no ML or FFT needed.
- **State machine pattern** — clean separation: `useVoiceDetection` manages state transitions, `useAudioRecorder` handles recording, `useAudioPlayer` handles playback. Each hook has a single responsibility.

## Setup

```bash
npm install
npx expo start
```

Requires a physical device (microphone not available in simulator).

## Tech Stack

- Expo SDK 53
- expo-av (recording + playback)
- rive-react-native (animated character)
- TypeScript
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with decisions and setup"
```
