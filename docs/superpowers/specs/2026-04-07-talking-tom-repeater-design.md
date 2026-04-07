# Talking Tom Repeater — Design Spec

## Overview

Expo React Native app implementing a "repeater" screen (like Talking Tom). A Rive-animated character listens to the user's voice, records it automatically, and plays it back with a higher pitch. No buttons — fully automatic voice detection and playback.

## Rive Character

- **File:** `assets/wave-hear-and-talk.riv` (from [Rive Community](https://rive.app/community/files/5628-11215-wave-hear-and-talk/))
- **State Machine:** `"State Machine 1"`
- **Animations/States:** `idle`, `wave`, `Hear` (with `hands_hear_start`/`hands_hear_stop`), `Talk`

## Tech Stack

- **Expo SDK 53** (latest stable)
- **Expo Router** — file-based routing
- **expo-av** — recording with metering + playback with pitch shift
- **rive-react-native** — animated character
- **TypeScript** — strict mode
- No external APIs, no servers

## Project Structure

```
talking-tom/
├── app/
│   ├── _layout.tsx              # Root layout (Expo Router)
│   └── index.tsx                # Main (and only) screen
├── components/
│   ├── Character.tsx            # Rive character + animation state management
│   └── PermissionScreen.tsx     # Custom microphone permission screen
├── hooks/
│   ├── useAudioRecorder.ts      # Recording + metering logic
│   ├── useAudioPlayer.ts        # Playback with pitch shift
│   └── useVoiceDetection.ts     # State machine: idle → listening → playing
├── constants/
│   └── audio.ts                 # Thresholds, timeouts, pitch rate
├── assets/
│   └── wave-hear-and-talk.riv
└── README.md
```

## State Machine

The app has 4 states:

```
PERMISSION → IDLE → LISTENING → PLAYING → IDLE → ...
```

### PERMISSION

- Shown on first launch
- Custom screen: microphone icon + explanation text + "Allow" button
- On press → `Audio.requestPermissionsAsync()` (system dialog)
- If denied with `canAskAgain: false` → show instructions + `Linking.openSettings()` button
- `AppState` listener re-checks permission when returning from settings

### IDLE

- Character plays `idle` animation
- Recording is already running "hot" (continuously recording)
- Metering is polled every 100ms — waiting for voice to exceed threshold
- When `metering > METERING_THRESHOLD` → transition to LISTENING

### LISTENING

- Character transitions to `Hear` animation (hands to ears)
- Silence timer starts; resets every time voice is detected again
- When `metering <= METERING_THRESHOLD` for `SILENCE_DURATION` (1000ms) → transition to PLAYING

### PLAYING

- Recording stops, file URI saved
- Character transitions to `Talk` animation
- Audio played back via `Audio.Sound` with `rate: 1.5, shouldCorrectPitch: false`
  - `shouldCorrectPitch: false` means pitch rises proportionally with rate → "chipmunk" effect
- When playback finishes (`didJustFinish: true`) → start new "hot" recording → transition to IDLE

### Rive State Mapping

| App State | Rive Animation | Trigger |
|-----------|---------------|---------|
| IDLE      | `idle`        | default |
| LISTENING | `Hear`        | fire on enter |
| PLAYING   | `Talk`        | fire on enter |

## Audio Pipeline

### Recording (useAudioRecorder)

- On app start (after permission) → create `Audio.Recording` with `isMeteringEnabled: true`
- Preset: `Audio.RecordingOptionsPresets.HIGH_QUALITY` (AAC, 44.1kHz)
- `setInterval` every 100ms → `getStatusAsync()` → read `metering` (dB value)
- Hook returns: `{ metering, startRecording, stopRecording, uri }`
- After `stopRecording()` — file is saved, URI available for player
- After playback completes — `startRecording()` creates new recording instance

### Voice Detection (useVoiceDetection)

- Receives `metering` from recorder
- `metering > THRESHOLD` → state `LISTENING`, reset silence timer
- `metering <= THRESHOLD` for `SILENCE_DURATION` → state `PLAYING`
- Simple reducer: `(state, metering) → newState`

### Playback (useAudioPlayer)

- Receives file URI
- `Audio.Sound.createAsync(uri, { rate: 1.5, shouldCorrectPitch: false })`
- `onPlaybackStatusUpdate` → when `didJustFinish: true` → callback to return to IDLE
- After playback → `sound.unloadAsync()` for memory cleanup

### Constants (constants/audio.ts)

```ts
METERING_THRESHOLD = -30    // dB, voice detection threshold
SILENCE_DURATION = 1000     // ms, silence before stopping
PITCH_RATE = 1.5            // speed/pitch multiplier
METERING_INTERVAL = 100     // ms, polling interval
```

## UI Components

### index.tsx (Main Screen)

- Checks microphone permission → shows `PermissionScreen` or `Character`
- Connects hooks: `useAudioRecorder` → `useVoiceDetection` → `useAudioPlayer`
- Passes current state (`idle`/`listening`/`playing`) to `Character`
- Full-screen layout, no buttons, no navigation

### Character.tsx

- `rive-react-native` component with `RiveRef`
- Loads `.riv` file from assets
- State machine: `"State Machine 1"`
- On app state change → fires appropriate Rive trigger/input
- Full screen, `resizeMode: 'contain'`
- Solid background color

### PermissionScreen.tsx

- Microphone icon (Expo vector icons)
- Text: "The app needs microphone access to record your voice"
- "Allow" button → `Audio.requestPermissionsAsync()`
- If denied → instructions text + `Linking.openSettings()` button
- Clean, minimal design

### Styles

- `StyleSheet.create` — native styles, no external UI libraries
- Minimalist design — focus on the character

## Error Handling & Edge Cases

### Audio Session (iOS)

- `Audio.setAudioModeAsync()` on start: `allowsRecordingIOS: true, playsInSilentModeIOS: true`
- Before playback: `allowsRecordingIOS: false` (otherwise iOS mutes playback)
- After playback: restore `allowsRecordingIOS: true` for new recording

### Lifecycle

- `AppState` listener — app goes to background → stop recording
- Returning to foreground → restart "hot" recording
- `useEffect` cleanup — stop recording and unload sound on unmount

### Edge Cases

- User speaks during playback → ignored (recording not active in PLAYING state)
- Very short recording (<300ms) → play as-is, no filtering
- Recording failure → retry: create new instance, return to IDLE

## Approach Rationale

**Continuous "hot" recording (Approach 2)** was chosen over start-on-voice (Approach 1) because:
- Does not lose the beginning of a phrase (recording is already running when voice is detected)
- Shows more mature engineering thinking for a test task
- Short silence at the beginning of recording is imperceptible at higher pitch playback

**expo-av** was chosen over `react-native-audio-api` because:
- Stays within Expo ecosystem — no prebuild needed
- Built-in metering and pitch/rate control are sufficient
- Simpler setup and maintenance
