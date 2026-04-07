# Charlie — Voice Repeater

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

- Expo SDK 54
- expo-av (recording + playback)
- rive-react-native (animated character)
- TypeScript
