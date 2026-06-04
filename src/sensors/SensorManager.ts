/**
 * SensorManager — owns the lifecycle of all hardware sensor subscriptions.
 *
 * Responsibilities:
 *  - Request permissions (where the platform requires them, e.g. web/iOS motion).
 *  - Detect which sensors are available (the Light Sensor is Android-only).
 *  - Subscribe at a single, battery-conscious sample rate (SAMPLE_INTERVAL_MS).
 *  - Combine the three taught sensors (Accelerometer, Gyroscope, Light) into one
 *    aligned frame, emitted on each accelerometer tick (the primary clock).
 *  - Tear every subscription down on stop(), guaranteeing no leaks.
 *
 * Taught sensors lead: Accelerometer + Gyroscope + Light Sensor. The frame's
 * `light` is null when the Light Sensor is unavailable, and the detector falls
 * back to motion-only phone-handling detection in that case.
 */
import { Accelerometer, Gyroscope, LightSensor } from 'expo-sensors';
import { RawFrame, Vector3 } from '../detection/eventDetector';

/** Subscription handle returned by expo-sensors' addListener. */
type Subscription = ReturnType<typeof Accelerometer.addListener>;
import { SAMPLE_INTERVAL_MS } from '../detection/thresholds';

export interface SensorAvailability {
  accelerometer: boolean;
  gyroscope: boolean;
  light: boolean;
}

export type FrameCallback = (frame: RawFrame) => void;

export class SensorManager {
  private subscriptions: Subscription[] = [];
  private latestAccel: Vector3 = { x: 0, y: 0, z: 0 };
  private latestGyro: Vector3 = { x: 0, y: 0, z: 0 };
  private latestLight: number | null = null;
  private running = false;

  availability: SensorAvailability = {
    accelerometer: false,
    gyroscope: false,
    light: false,
  };

  /** Best-effort permission request. Most native sensors need none, but web and
   *  some platforms gate motion behind a prompt — calling these is harmless. */
  static async requestPermissions(): Promise<void> {
    try {
      await Accelerometer.requestPermissionsAsync?.();
      await Gyroscope.requestPermissionsAsync?.();
    } catch {
      // Permissions API not implemented on this platform — safe to ignore.
    }
  }

  /** Probe which sensors this device actually exposes. */
  async checkAvailability(): Promise<SensorAvailability> {
    const [accelerometer, gyroscope, light] = await Promise.all([
      Accelerometer.isAvailableAsync().catch(() => false),
      Gyroscope.isAvailableAsync().catch(() => false),
      LightSensor.isAvailableAsync().catch(() => false),
    ]);
    this.availability = { accelerometer, gyroscope, light };
    return this.availability;
  }

  /** Subscribe to all available sensors and start emitting combined frames. */
  async start(onFrame: FrameCallback): Promise<void> {
    if (this.running) return;
    this.running = true;

    await SensorManager.requestPermissions();
    await this.checkAvailability();

    // Single sample rate for every sensor keeps frames aligned and power low.
    Accelerometer.setUpdateInterval(SAMPLE_INTERVAL_MS);
    Gyroscope.setUpdateInterval(SAMPLE_INTERVAL_MS);
    LightSensor.setUpdateInterval(SAMPLE_INTERVAL_MS);

    if (this.availability.gyroscope) {
      this.subscriptions.push(
        Gyroscope.addListener((d) => {
          this.latestGyro = { x: d.x, y: d.y, z: d.z };
        })
      );
    }

    if (this.availability.light) {
      this.subscriptions.push(
        LightSensor.addListener((d) => {
          this.latestLight = d.illuminance;
        })
      );
    }

    // The accelerometer is the primary clock: every tick emits one full frame
    // built from the most recent reading of each sensor.
    if (this.availability.accelerometer) {
      this.subscriptions.push(
        Accelerometer.addListener((d) => {
          this.latestAccel = { x: d.x, y: d.y, z: d.z };
          onFrame({
            accel: this.latestAccel,
            gyro: this.latestGyro,
            light: this.availability.light ? this.latestLight : null,
          });
        })
      );
    }
  }

  /** Remove every subscription. Safe to call multiple times. */
  stop(): void {
    this.subscriptions.forEach((s) => s.remove());
    this.subscriptions = [];
    this.running = false;
  }

  isRunning(): boolean {
    return this.running;
  }
}
