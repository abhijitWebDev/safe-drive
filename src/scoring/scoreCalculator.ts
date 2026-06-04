/**
 * Driving-score calculation.
 *
 * Score starts at 100 and each detected event deducts its penalty (defined in
 * detection/thresholds.ts). The score is clamped to the 0–100 range. A final
 * safety rating is derived from fixed score bands.
 */
import { DrivingEvent, DrivingEventType, SafetyRating, emptyEventCounts } from '../types';

export const STARTING_SCORE = 100;

/** Total points deducted by a list of events. */
export const totalPenalty = (events: DrivingEvent[]): number =>
  events.reduce((sum, e) => sum + e.penalty, 0);

/** Current score given the events so far, clamped to [0, 100]. */
export const computeScore = (events: DrivingEvent[]): number =>
  Math.max(0, Math.min(STARTING_SCORE, STARTING_SCORE - totalPenalty(events)));

/** Map a 0–100 score to a human-friendly safety rating. */
export const ratingForScore = (score: number): SafetyRating => {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Fair';
  if (score >= 40) return 'Poor';
  return 'Dangerous';
};

/** Tally events by type. */
export const countEvents = (events: DrivingEvent[]): Record<DrivingEventType, number> => {
  const counts = emptyEventCounts();
  for (const e of events) counts[e.type] += 1;
  return counts;
};
