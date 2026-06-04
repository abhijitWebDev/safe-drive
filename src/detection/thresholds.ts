/**
 * ============================================================================
 *  DETECTION THRESHOLDS & PENALTIES  —  the single source of truth for tuning
 * ============================================================================
 *
 * All event-detection behavior is controlled from this file so thresholds are
 * easy to find, document, and tune. The README reproduces this table.
 *
 * UNITS
 *  - Accelerometer (expo-sensors): values are in **g** (1 g ≈ 9.81 m/s²) and
 *    INCLUDE gravity. We low-pass-filter to estimate the gravity vector and
 *    subtract it, leaving *linear* (dynamic) acceleration used for detection.
 *  - Gyroscope (expo-sensors): rotation rate in **radians/second**.
 *  - LightSensor (expo-sensors, Android only): illuminance in **lux**.
 *
 * MOUNTING ASSUMPTION (documented; configurable via FORWARD_AXIS / LATERAL_AXIS)
 *  The phone is assumed to be in a portrait dashboard mount, screen facing the
 *  driver. With expo-sensors device axes (x = right, y = top, z = out of screen):
 *    • Car forward/backward acceleration  ->  z axis   (FORWARD_AXIS)
 *    • Car left/right (lateral) accel      ->  x axis   (LATERAL_AXIS)
 *    • Turning the car rotates the device  ->  captured by gyroscope magnitude
 *  Braking decelerates the car, producing a NEGATIVE linear-z; accelerating
 *  produces a POSITIVE linear-z. If a tester mounts differently, harsh events
 *  still surface as Excessive Movement / Sharp Turn.
 */

import { DrivingEventType } from '../types';

/** How often sensors are sampled. 10 Hz is plenty for vehicle dynamics and is
 *  battery-friendly (vs. the default ~60 Hz). */
export const SAMPLE_INTERVAL_MS = 100;

/** Low-pass smoothing factor used to estimate the gravity vector from the
 *  raw accelerometer (gravity = alpha*gravity + (1-alpha)*raw). Higher = slower. */
export const GRAVITY_LPF_ALPHA = 0.8;

/** Axis mapping (see mounting assumption above). */
export const FORWARD_AXIS: 'x' | 'y' | 'z' = 'z';
export const LATERAL_AXIS: 'x' | 'y' | 'z' = 'x';

/** ---- Accelerometer thresholds (linear acceleration, in g) ---- */
export const THRESHOLDS = {
  /** Forward linear accel below this (i.e. strong deceleration) → Harsh Braking. */
  HARSH_BRAKING_G: -0.3,
  /** Forward linear accel above this → Harsh Acceleration. */
  HARSH_ACCELERATION_G: 0.3,
  /** Total linear-acceleration magnitude above this → Excessive Device Movement. */
  EXCESSIVE_MOVEMENT_G: 1.2,

  /** ---- Gyroscope thresholds (rad/s) ---- */
  /** Rotation-rate magnitude above this → Sharp Turn. */
  SHARP_TURN_RAD: 1.2,
  /** Change in rotation rate between samples above this → Aggressive Steering
   *  (rapid "sawing" of the wheel / abrupt direction reversals). */
  AGGRESSIVE_STEERING_JERK_RAD: 3.0,

  /** ---- Phone-handling thresholds ---- */
  /** Gyro magnitude that must accompany a light change to count as handling. */
  PHONE_HANDLING_GYRO_RAD: 0.9,
  /** Relative change in ambient light vs. its baseline (0.5 = 50%) that, paired
   *  with rotation, indicates the phone was picked up or the sensor covered. */
  PHONE_HANDLING_LIGHT_REL_DELTA: 0.5,
  /** iOS fallback (no Light Sensor): linear-accel magnitude that, paired with
   *  rotation, indicates the phone was picked up. */
  PHONE_HANDLING_FALLBACK_ACCEL_G: 0.6,
} as const;

/** Light-sensor baseline smoothing (tracks "ambient" so we can detect deltas). */
export const LIGHT_LPF_ALPHA = 0.9;
/** Below this many lux the environment is considered dark (night / tunnel). */
export const NIGHT_LUX = 30;
/** Lux readings below this are ignored when computing a relative delta to avoid
 *  divide-by-tiny-number noise in near-darkness. */
export const LIGHT_DELTA_FLOOR_LUX = 10;

/** Per-event cooldown: once an event fires it can't fire again for this long.
 *  Prevents a single hard brake from being counted dozens of times at 10 Hz. */
export const COOLDOWN_MS: Record<DrivingEventType, number> = {
  HARSH_BRAKING: 1500,
  HARSH_ACCELERATION: 1500,
  SHARP_TURN: 1500,
  AGGRESSIVE_STEERING: 1200,
  EXCESSIVE_MOVEMENT: 1000,
  PHONE_HANDLING: 2500,
};

/** Points deducted from the score (which starts at 100) per detected event. */
export const PENALTIES: Record<DrivingEventType, number> = {
  HARSH_BRAKING: 5,
  HARSH_ACCELERATION: 5,
  SHARP_TURN: 3,
  AGGRESSIVE_STEERING: 4,
  EXCESSIVE_MOVEMENT: 2,
  PHONE_HANDLING: 10,
};
