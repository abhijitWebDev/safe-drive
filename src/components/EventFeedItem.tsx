import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, EVENT_VISUALS, font, radius, spacing } from '../theme';
import { DrivingEvent } from '../types';
import { formatDuration } from '../utils/format';

/** One row in the live event feed / summary event list. */
export const EventFeedItem: React.FC<{ event: DrivingEvent }> = ({ event }) => {
  const v = EVENT_VISUALS[event.type];
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: v.color }]}>
        <Text style={styles.emoji}>{v.emoji}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.label}>{v.label}</Text>
        <Text style={styles.meta}>
          at {formatDuration(event.elapsedMs)} · reading {event.magnitude}
        </Text>
      </View>
      <Text style={[styles.penalty, { color: v.color }]}>−{event.penalty}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 18 },
  body: { flex: 1, marginLeft: spacing.md },
  label: { color: colors.text, fontSize: font.body, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: font.tiny, marginTop: 2, fontVariant: ['tabular-nums'] },
  penalty: { fontSize: font.h3, fontWeight: '800' },
});
