# 🚗 Safe Drive — Sensor-Based Driving Safety Score

A React Native (Expo) mobile app that uses the phone's **motion and light sensors** to
analyze driving behavior in real time, detect risky events (harsh braking, sharp turns,
phone handling, etc.), and produce a **0–100 driving safety score** with a session summary
and analytics dashboard.

The same ideas power real-world **insurance telematics**, **fleet management**, and
**driver-safety** systems.

---

## 1. Project Overview

Mount your phone in a dashboard cradle, tap **Start Drive**, and drive. While driving, the
app samples the **accelerometer, gyroscope, and light sensor** at 10 Hz, runs each frame
through an event-detection engine, and updates a live score. When you tap **End Drive**, the
session is saved and you get a full summary: score gauge, safety rating, event breakdown,
event timeline, AI-style coaching feedback, and a comparison against your past drives.

### Screens
| Screen | What it shows |
| --- | --- |
| **Dashboard** | Start button, drive count / average / best score, and history of past drives. |
| **Active Drive** | Live score gauge, recording timer, live sensor readout, and a real-time event feed. |
| **Summary** | Final score + rating, drive stats, event breakdown, timeline, AI feedback, history comparison. |

---

## 2. Tech Stack

- **Expo SDK 55** + **React Native 0.83** + **TypeScript**
- **expo-sensors** — Accelerometer, Gyroscope, LightSensor
- **@react-native-async-storage/async-storage** — persisting drive history
- **react-native-svg** — score gauge & event timeline visualizations
- **react-native-safe-area-context** — safe-area layout
- **No navigation library** — three tightly-coupled screens are driven by a small
  state machine in `DriveContext`, keeping the bundle small and the data flow obvious.

---

## 3. Sensors Used

The three sensors **taught in class** are the backbone of the system:

| Sensor | Module | Used for |
| --- | --- | --- |
| **Accelerometer** ⭐ | `expo-sensors` (g, incl. gravity) | Harsh braking, harsh acceleration, excessive device movement |
| **Gyroscope** ⭐ | `expo-sensors` (rad/s) | Sharp turns, aggressive steering, phone-handling rotation |
| **Light Sensor** ⭐ | `expo-sensors` (lux, **Android only**) | Phone-handling detection (cover/pick-up) + day/night/tunnel context |

> **Light Sensor is the highlight of phone-handling detection.** When the phone sits in a
> mount, ambient light is stable. Picking it up — or covering the sensor with a hand —
> produces a sharp change in illuminance. Combined with gyroscope rotation, that flags
> *phone handling*. On iOS (no Light Sensor) the detector automatically falls back to a
> motion-only heuristic.

**Sensor lifecycle & permissions** are centralized in `src/sensors/SensorManager.ts`:
permissions are requested on start, availability is probed per-device, a single 10 Hz
sample rate is set for all sensors, and **every subscription is removed on `stop()`** (and
on provider unmount) so there are no leaks or background battery drain.

---

## 4. Event Detection Strategy

All detection lives in `src/detection/eventDetector.ts` and is configured entirely from
`src/detection/thresholds.ts`. Key techniques:

1. **Gravity removal.** The raw accelerometer includes gravity. A low-pass filter estimates
   the gravity vector each frame; subtracting it yields *linear* (dynamic) acceleration —
   the part caused by actual driving.
2. **Axis mapping (documented assumption).** Phone is assumed to be in a **portrait
   dashboard mount**, screen facing the driver. The forward/back axis is `z` and the lateral
   axis is `x` (both configurable in `thresholds.ts`). Forward deceleration ⇒ braking,
   forward acceleration ⇒ harsh acceleration.
3. **Rotation magnitude & jerk.** Sharp turns use the gyroscope **magnitude**; aggressive
   steering uses the **change in rotation rate between frames** (rapid "sawing" of the wheel).
4. **Light + rotation fusion** for phone handling (see above).
5. **Per-event cooldowns.** After an event fires, the same type is suppressed for ~1–2.5 s so
   a single hard brake isn't counted dozens of times at 10 Hz.
6. **Priority/suppression.** A phone pick-up isn't double-counted as a turn; a specific event
   (brake/turn) suppresses the generic "excessive movement" for that frame.

---

## 5. Threshold Values Chosen

Units: accelerometer in **g** (linear, gravity removed); gyroscope in **rad/s**; light in **lux**.

| Event | Signal | Threshold | Penalty |
| --- | --- | --- | --- |
| **Harsh Braking** | forward linear accel | `< −0.30 g` | **−5** |
| **Harsh Acceleration** | forward linear accel | `> +0.30 g` | **−5** |
| **Sharp Turn** | gyroscope magnitude | `> 1.2 rad/s` | **−3** |
| **Aggressive Steering** | gyro rate change (jerk) | `> 3.0 rad/s` between frames | **−4** |
| **Excessive Device Movement** | linear accel magnitude | `> 1.2 g` | **−2** |
| **Phone Handling** | light Δ `> 50%` of baseline **and** gyro `> 0.9 rad/s` (iOS fallback: gyro `> 0.9` + accel `> 0.6 g`) | — | **−10** |

Supporting constants: sample rate **100 ms (10 Hz)**, gravity LPF α **0.8**, light baseline
LPF α **0.9**, night threshold **< 30 lux**, cooldowns **1.0–2.5 s** per event.

> These are starting points tuned to be demonstrable by hand (tilting/jerking/rotating the
> phone, covering the light sensor) while staying in a realistic range for vehicle dynamics.
> Every value is in one file (`thresholds.ts`) and easy to retune.

---

## 6. Driving Score Calculation

Implemented in `src/scoring/scoreCalculator.ts`:

- Score **starts at 100**.
- Each detected event deducts its penalty (table above).
- The score is **clamped to `[0, 100]`** and updated live as events fire.
- A **safety rating** is derived from the final score:

| Score | Rating |
| --- | --- |
| 90–100 | **Excellent** |
| 75–89 | **Good** |
| 60–74 | **Fair** |
| 40–59 | **Poor** |
| 0–39 | **Dangerous** |

---

## 7. Performance & Battery Notes

- **10 Hz sampling** (not the ~60 Hz default) — enough for vehicle dynamics, far gentler on
  battery.
- **No re-render per frame.** Events are rare, so `events`/`score` state updates only when an
  event fires; the live sensor readout is **throttled to ~5 Hz**; the duration timer is a
  separate 1 s interval. Mutable state lives in refs.
- **Guaranteed cleanup.** Sensor subscriptions and timers are torn down on End Drive and on
  unmount.

---

## 8. How to Run Locally

> Requires Node 18+ and the **Expo Go** app on a physical device (sensors don't work in most
> emulators; the Light Sensor is **Android-only**).

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm start            # or: npx expo start

# 3. Open on your phone
#    - Scan the QR code with Expo Go (Android) or the Camera app (iOS)
#    - Or press "a" (Android) / "i" (iOS) for an emulator/simulator
```

**Tip for the demo:** put the phone flat or in a mount and tilt/jerk it forward & back
(braking/acceleration), rotate it quickly (sharp turn / steering), shake it (excessive
movement), and on Android cover the light sensor with your hand while rotating (phone
handling).

---

## 9. Assumptions Made

- **Mounting:** phone is in a portrait dashboard mount, screen facing the driver. The
  forward/lateral axis mapping reflects this and is configurable.
- **No GPS in this build.** Route replay / heatmaps need maps + API keys; they're listed as
  future work. All scoring is purely sensor-derived.
- **Light Sensor is Android-only** in `expo-sensors`; iOS uses a motion-only fallback for
  phone-handling.
- **Single-user, on-device storage** via AsyncStorage — no backend/account.
- Sensors are best demonstrated on a **physical device**; emulators usually report no motion.

---

## 10. Project Structure

```
src/
  sensors/SensorManager.ts        Sensor lifecycle, permissions, availability, 10 Hz frames
  detection/thresholds.ts         ALL tunable thresholds, penalties, cooldowns (documented)
  detection/eventDetector.ts      Gravity removal + detection rules (pure, testable)
  scoring/scoreCalculator.ts      Score, clamping, rating bands, event tallies
  storage/driveStorage.ts         AsyncStorage persistence + average score
  feedback/generateFeedback.ts    Rule-based coaching feedback (LLM-swappable)
  context/DriveContext.tsx        Session state machine wiring sensors → detection → UI
  components/                     ScoreGauge, EventTimeline, EventBreakdown, LiveSensorPanel, ...
  screens/                        DashboardScreen, ActiveDriveScreen, SummaryScreen
  theme.ts, types.ts, utils/
App.tsx                           Provider + 3-screen router
```

---

## 11. Stretch Goals Implemented

- ✅ **Event Timeline** — every event plotted along the drive duration (SVG).
- ✅ **AI-generated feedback** — coaching tips from the event mix. Generated locally (offline,
  free); the drive summary is shaped so it can be sent to the **Claude API** for richer,
  natural-language feedback — see `src/feedback/generateFeedback.ts`.
- ✅ **Historical drive comparison** — final score vs. your average on the summary screen.
- ⏳ **Route replay / heatmap** — future work (needs GPS + maps).

---

## 12. Demo Video

> _Add your demo link here._ The video should show: starting a session, live sensor readings,
> events being detected, the score updating, the summary dashboard, an explanation of the
> thresholds, and a walkthrough of `SensorManager.ts` + `eventDetector.ts`.

## 13. Screenshots

> _Add screenshots of the Dashboard, Active Drive, and Summary screens here._
