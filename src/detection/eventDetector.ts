/**
 * Stateful, frame-by-frame driving-event detector.
 *
 * `EventDetector` is deliberately pure of any React / sensor-subscription
 * concerns: you feed it raw sensor frames (10 Hz) via `process()` and it returns
 * any events that fired, applying gravity removal, baselines, thresholds, and
 * per-event cooldowns. This keeps the detection logic unit-testable and cheap to
 * run inside a high-frequency sensor callback.
 */
import {
  COOLDOWN_MS,
  FORWARD_AXIS,
  GRAVITY_LPF_ALPHA,
  LIGHT_DELTA_FLOOR_LUX,
  LIGHT_LPF_ALPHA,
  PENALTIES,
  THRESHOLDS,
} from './thresholds';
import { DrivingEvent, DrivingEventType } from '../types';

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/** One combined sensor sample. `light` is null when the Light Sensor is absent. */
export interface RawFrame {
  accel: Vector3; // g, includes gravity
  gyro: Vector3; // rad/s
  light: number | null; // lux
}

/** Derived per-frame values, exposed so the UI can show live linear values. */
export interface DerivedFrame {
  linearAccel: Vector3;
  linearMagnitude: number;
  forward: number;
  gyroMagnitude: number;
  gyroJerk: number;
  light: number | null;
}

const magnitude = (v: Vector3): number => Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);

export class EventDetector {
  private gravity: Vector3 | null = null;
  private prevGyro: Vector3 | null = null;
  private lightBaseline: number | null = null;
  private lastFiredAt: Partial<Record<DrivingEventType, number>> = {};
  private counter = 0;

  /** Peak readings, surfaced in the drive summary. */
  maxAccelG = 0;
  maxGyroRad = 0;

  reset(): void {
    this.gravity = null;
    this.prevGyro = null;
    this.lightBaseline = null;
    this.lastFiredAt = {};
    this.counter = 0;
    this.maxAccelG = 0;
    this.maxGyroRad = 0;
  }

  /** Compute derived values from a raw frame and update running filters. */
  private derive(frame: RawFrame): DerivedFrame {
    const { accel, gyro, light } = frame;

    // --- Gravity removal via low-pass filter ---
    if (this.gravity === null) {
      this.gravity = { ...accel };
    } else {
      const a = GRAVITY_LPF_ALPHA;
      this.gravity = {
        x: a * this.gravity.x + (1 - a) * accel.x,
        y: a * this.gravity.y + (1 - a) * accel.y,
        z: a * this.gravity.z + (1 - a) * accel.z,
      };
    }
    const linearAccel: Vector3 = {
      x: accel.x - this.gravity.x,
      y: accel.y - this.gravity.y,
      z: accel.z - this.gravity.z,
    };
    const linearMagnitude = magnitude(linearAccel);
    const forward = linearAccel[FORWARD_AXIS];

    // --- Gyroscope magnitude + jerk (rate-of-change of rotation) ---
    const gyroMagnitude = magnitude(gyro);
    const gyroJerk = this.prevGyro
      ? magnitude({
          x: gyro.x - this.prevGyro.x,
          y: gyro.y - this.prevGyro.y,
          z: gyro.z - this.prevGyro.z,
        })
      : 0;
    this.prevGyro = { ...gyro };

    // --- Light baseline tracking ---
    if (light !== null) {
      this.lightBaseline =
        this.lightBaseline === null
          ? light
          : LIGHT_LPF_ALPHA * this.lightBaseline + (1 - LIGHT_LPF_ALPHA) * light;
    }

    // Track peaks for the summary.
    if (linearMagnitude > this.maxAccelG) this.maxAccelG = linearMagnitude;
    if (gyroMagnitude > this.maxGyroRad) this.maxGyroRad = gyroMagnitude;

    return { linearAccel, linearMagnitude, forward, gyroMagnitude, gyroJerk, light };
  }

  /** True if `type` is allowed to fire at `now` (cooldown elapsed). */
  private ready(type: DrivingEventType, now: number): boolean {
    const last = this.lastFiredAt[type] ?? -Infinity;
    return now - last >= COOLDOWN_MS[type];
  }

  private make(type: DrivingEventType, now: number, elapsedMs: number, mag: number): DrivingEvent {
    this.lastFiredAt[type] = now;
    this.counter += 1;
    return {
      id: `${type}-${now}-${this.counter}`,
      type,
      timestamp: now,
      elapsedMs,
      magnitude: Number(mag.toFixed(3)),
      penalty: PENALTIES[type],
    };
  }

  /**
   * Process one frame. Returns the events that fired this frame (usually 0–1,
   * occasionally 2 when distinct phenomena co-occur, e.g. braking into a turn).
   */
  process(frame: RawFrame, elapsedMs: number, now: number): { events: DrivingEvent[]; derived: DerivedFrame } {
    const d = this.derive(frame);
    const events: DrivingEvent[] = [];
    const fired = new Set<DrivingEventType>();

    // 1) Phone handling — highest priority so a pick-up isn't also logged as a
    //    turn or excessive movement. Primary signal: a sharp ambient-light
    //    change (Light Sensor) paired with rotation. Fallback (no Light Sensor):
    //    strong rotation + linear acceleration together.
    const lightDelta =
      d.light !== null && this.lightBaseline !== null
        ? Math.abs(d.light - this.lightBaseline) /
          Math.max(this.lightBaseline, LIGHT_DELTA_FLOOR_LUX)
        : 0;
    const phoneByLight =
      d.light !== null &&
      lightDelta > THRESHOLDS.PHONE_HANDLING_LIGHT_REL_DELTA &&
      d.gyroMagnitude > THRESHOLDS.PHONE_HANDLING_GYRO_RAD;
    const phoneByFallback =
      d.light === null &&
      d.gyroMagnitude > THRESHOLDS.PHONE_HANDLING_GYRO_RAD &&
      d.linearMagnitude > THRESHOLDS.PHONE_HANDLING_FALLBACK_ACCEL_G;
    if ((phoneByLight || phoneByFallback) && this.ready('PHONE_HANDLING', now)) {
      events.push(this.make('PHONE_HANDLING', now, elapsedMs, d.gyroMagnitude));
      fired.add('PHONE_HANDLING');
    }

    // 2) Aggressive steering — abrupt change in rotation rate (wheel sawing).
    if (
      !fired.has('PHONE_HANDLING') &&
      d.gyroJerk > THRESHOLDS.AGGRESSIVE_STEERING_JERK_RAD &&
      this.ready('AGGRESSIVE_STEERING', now)
    ) {
      events.push(this.make('AGGRESSIVE_STEERING', now, elapsedMs, d.gyroJerk));
      fired.add('AGGRESSIVE_STEERING');
    }

    // 3) Sharp turn — sustained high rotation rate.
    if (
      !fired.has('PHONE_HANDLING') &&
      d.gyroMagnitude > THRESHOLDS.SHARP_TURN_RAD &&
      this.ready('SHARP_TURN', now)
    ) {
      events.push(this.make('SHARP_TURN', now, elapsedMs, d.gyroMagnitude));
      fired.add('SHARP_TURN');
    }

    // 4) Harsh braking — strong forward deceleration.
    if (d.forward < THRESHOLDS.HARSH_BRAKING_G && this.ready('HARSH_BRAKING', now)) {
      events.push(this.make('HARSH_BRAKING', now, elapsedMs, d.forward));
      fired.add('HARSH_BRAKING');
    }

    // 5) Harsh acceleration — strong forward acceleration.
    if (d.forward > THRESHOLDS.HARSH_ACCELERATION_G && this.ready('HARSH_ACCELERATION', now)) {
      events.push(this.make('HARSH_ACCELERATION', now, elapsedMs, d.forward));
      fired.add('HARSH_ACCELERATION');
    }

    // 6) Excessive movement — large overall jolt not already explained by a
    //    more specific event this frame.
    const moreSpecific =
      fired.has('HARSH_BRAKING') ||
      fired.has('HARSH_ACCELERATION') ||
      fired.has('SHARP_TURN') ||
      fired.has('AGGRESSIVE_STEERING') ||
      fired.has('PHONE_HANDLING');
    if (
      !moreSpecific &&
      d.linearMagnitude > THRESHOLDS.EXCESSIVE_MOVEMENT_G &&
      this.ready('EXCESSIVE_MOVEMENT', now)
    ) {
      events.push(this.make('EXCESSIVE_MOVEMENT', now, elapsedMs, d.linearMagnitude));
      fired.add('EXCESSIVE_MOVEMENT');
    }

    return { events, derived: d };
  }
}
