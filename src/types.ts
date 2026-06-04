/**
 * Shared domain types for Safe-Drive.
 */

/** The six driving events Safe-Drive detects from sensor data. */
export type DrivingEventType =
  | 'HARSH_BRAKING'
  | 'HARSH_ACCELERATION'
  | 'SHARP_TURN'
  | 'AGGRESSIVE_STEERING'
  | 'EXCESSIVE_MOVEMENT'
  | 'PHONE_HANDLING';

/** A single detected driving event. */
export interface DrivingEvent {
  id: string;
  type: DrivingEventType;
  /** Wall-clock time of detection (epoch ms). */
  timestamp: number;
  /** Time since the drive started (ms) — used for the timeline. */
  elapsedMs: number;
  /** The measured value that crossed the threshold (for transparency/debugging). */
  magnitude: number;
  /** Points deducted from the score for this event. */
  penalty: number;
}

/** Latest sensor readings, surfaced to the UI for the live readout. */
export interface SensorSnapshot {
  accel: Vector3WithMagnitude;
  gyro: Vector3WithMagnitude;
  /** Ambient light in lux. `null` when the Light Sensor is unavailable (e.g. iOS). */
  light: number | null;
}

export interface Vector3WithMagnitude {
  x: number;
  y: number;
  z: number;
  /** sqrt(x^2 + y^2 + z^2) */
  magnitude: number;
}

export type SafetyRating = 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Dangerous';

/** A completed, persisted drive. */
export interface DriveRecord {
  id: string;
  startedAt: number;
  endedAt: number;
  durationMs: number;
  /** Distance is not GPS-tracked in this build; kept optional for future work. */
  score: number;
  rating: SafetyRating;
  events: DrivingEvent[];
  eventCounts: Record<DrivingEventType, number>;
  /** Peak readings observed during the drive (for analytics). */
  maxAccelG: number;
  maxGyroRad: number;
  /** Average ambient light (lux), or null if the Light Sensor was unavailable. */
  avgLightLux: number | null;
  /** True when the drive happened mostly in low light. */
  nightDriving: boolean;
}

/** Empty event-count map helper. */
export const emptyEventCounts = (): Record<DrivingEventType, number> => ({
  HARSH_BRAKING: 0,
  HARSH_ACCELERATION: 0,
  SHARP_TURN: 0,
  AGGRESSIVE_STEERING: 0,
  EXCESSIVE_MOVEMENT: 0,
  PHONE_HANDLING: 0,
});
