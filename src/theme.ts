/**
 * Visual design tokens (colors, spacing, typography) and per-event presentation
 * metadata (label, emoji, color). Behavioral numbers live in detection/thresholds.ts;
 * this file is purely presentation.
 */
import { DrivingEventType, SafetyRating } from './types';

export const colors = {
  bg: '#0B1020',
  surface: '#161C2D',
  surfaceAlt: '#1F2740',
  border: '#2A3350',
  text: '#F5F7FA',
  textMuted: '#9AA6C0',
  primary: '#3B82F6',
  primaryDark: '#2563EB',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  accent: '#8B5CF6',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
};

export const font = {
  h1: 30,
  h2: 22,
  h3: 18,
  body: 15,
  small: 13,
  tiny: 11,
};

export interface EventVisual {
  label: string;
  short: string;
  emoji: string;
  color: string;
}

/** Presentation for each event type. Penalty values live in thresholds.ts. */
export const EVENT_VISUALS: Record<DrivingEventType, EventVisual> = {
  HARSH_BRAKING: { label: 'Harsh Braking', short: 'Brake', emoji: '🛑', color: '#EF4444' },
  HARSH_ACCELERATION: { label: 'Harsh Acceleration', short: 'Accel', emoji: '🚀', color: '#F97316' },
  SHARP_TURN: { label: 'Sharp Turn', short: 'Turn', emoji: '↪️', color: '#EAB308' },
  AGGRESSIVE_STEERING: { label: 'Aggressive Steering', short: 'Steer', emoji: '🌀', color: '#F59E0B' },
  EXCESSIVE_MOVEMENT: { label: 'Excessive Device Movement', short: 'Shake', emoji: '📳', color: '#A855F7' },
  PHONE_HANDLING: { label: 'Phone Handling', short: 'Phone', emoji: '📱', color: '#EC4899' },
};

/** Color for a safety rating band. */
export const ratingColor = (rating: SafetyRating): string => {
  switch (rating) {
    case 'Excellent':
      return colors.success;
    case 'Good':
      return '#84CC16';
    case 'Fair':
      return colors.warning;
    case 'Poor':
      return '#F97316';
    case 'Dangerous':
      return colors.danger;
  }
};
