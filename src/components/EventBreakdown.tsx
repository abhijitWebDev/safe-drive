import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, EVENT_VISUALS, font, radius, spacing } from '../theme';
import { PENALTIES } from '../detection/thresholds';
import { DrivingEventType } from '../types';

interface Props {
  counts: Record<DrivingEventType, number>;
}

const ORDER: DrivingEventType[] = [
  'HARSH_BRAKING',
  'HARSH_ACCELERATION',
  'SHARP_TURN',
  'AGGRESSIVE_STEERING',
  'EXCESSIVE_MOVEMENT',
  'PHONE_HANDLING',
];

/** Horizontal-bar breakdown of how many of each event type occurred. */
export const EventBreakdown: React.FC<Props> = ({ counts }) => {
  const max = Math.max(1, ...ORDER.map((t) => counts[t]));
  return (
    <View>
      {ORDER.map((type) => {
        const n = counts[type];
        const v = EVENT_VISUALS[type];
        const widthPct = `${(n / max) * 100}%` as const;
        return (
          <View key={type} style={styles.row}>
            <Text style={styles.emoji}>{v.emoji}</Text>
            <View style={styles.body}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>{v.label}</Text>
                <Text style={styles.count}>
                  {n} {n > 0 ? `· −${n * PENALTIES[type]}` : ''}
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[styles.fill, { width: n > 0 ? widthPct : 2, backgroundColor: v.color }]}
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  emoji: { fontSize: 20, width: 28, textAlign: 'center' },
  body: { flex: 1, marginLeft: spacing.sm },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  label: { color: colors.text, fontSize: font.small, fontWeight: '600' },
  count: { color: colors.textMuted, fontSize: font.small, fontVariant: ['tabular-nums'] },
  track: { height: 8, backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
});
