/**
 * Rule-based driving feedback generator (the "AI feedback" stretch goal).
 *
 * This produces coaching tips locally from the event mix and score — no network
 * call, so it works offline and costs nothing. The structure (a prompt-style
 * summary of the drive + targeted tips) is intentionally shaped so it could be
 * swapped for a real LLM call (e.g. the Claude API) by sending the same drive
 * summary as context; see README "AI feedback" for the upgrade path.
 */
import { DriveRecord, DrivingEventType } from '../types';
import { EVENT_VISUALS } from '../theme';

const TIPS: Record<DrivingEventType, string> = {
  HARSH_BRAKING:
    'Brake earlier and more gradually — anticipate stops by reading traffic further ahead.',
  HARSH_ACCELERATION:
    'Ease onto the accelerator. Smooth starts cut fuel use and wear, and feel safer for passengers.',
  SHARP_TURN: 'Slow down before corners so you can take them smoothly rather than late and fast.',
  AGGRESSIVE_STEERING:
    'Make steering inputs gentle and deliberate; rapid corrections suggest distraction or excess speed.',
  EXCESSIVE_MOVEMENT:
    'Secure the phone in a proper mount — loose jostling adds noise and can indicate rough handling.',
  PHONE_HANDLING:
    'Avoid touching the phone while driving. Set navigation before you leave and use voice controls.',
};

export interface DriveFeedback {
  /** One-line headline summarising the drive. */
  headline: string;
  /** Targeted coaching tips, most-frequent issues first. */
  tips: string[];
}

export const generateFeedback = (drive: DriveRecord): DriveFeedback => {
  const { score, rating, eventCounts, durationMs, nightDriving } = drive;
  const minutes = Math.max(1, Math.round(durationMs / 60000));

  let headline: string;
  if (score >= 90) {
    headline = `Excellent driving — a calm, smooth ${minutes}-minute trip with very few risky events.`;
  } else if (score >= 75) {
    headline = `Good drive overall, with a few moments to tighten up over ${minutes} minutes.`;
  } else if (score >= 60) {
    headline = `A fair drive — several risky events crept in across ${minutes} minutes.`;
  } else if (score >= 40) {
    headline = `Rough drive — frequent harsh events pulled your score down over ${minutes} minutes.`;
  } else {
    headline = `Dangerous drive — many harsh events detected in ${minutes} minutes. Please slow down.`;
  }

  // Rank event types by how often they occurred and turn the top few into tips.
  const ranked = (Object.entries(eventCounts) as [DrivingEventType, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  const tips = ranked
    .slice(0, 3)
    .map(([type, n]) => `${EVENT_VISUALS[type].emoji} ${TIPS[type]} (${n}×)`);

  if (tips.length === 0) {
    tips.push('🌟 No risky events detected — keep up the smooth, attentive driving!');
  }
  if (nightDriving) {
    tips.push('🌙 This was a low-light drive — extra following distance helps at night.');
  }

  return { headline, tips };
};
