import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { AppButton } from '../components/AppButton';
import { LiveSensorPanel } from '../components/LiveSensorPanel';
import { EventFeedItem } from '../components/EventFeedItem';
import { ScoreGauge } from '../components/ScoreGauge';
import { useDrive } from '../context/DriveContext';
import { colors, font, radius, spacing } from '../theme';
import { formatDuration } from '../utils/format';

export const ActiveDriveScreen: React.FC = () => {
  const { score, events, snapshot, elapsedMs, availability, endDrive } = useDrive();

  const noSensors = !availability.accelerometer && !availability.gyroscope;

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.recording}>
          <View style={styles.recDot} />
          <Text style={styles.recText}>RECORDING</Text>
        </View>
        <Text style={styles.timer}>{formatDuration(elapsedMs)}</Text>
      </View>

      <View style={styles.topRow}>
        <ScoreGauge score={score} size={120} strokeWidth={12} hideRating />
        <View style={styles.topStats}>
          <Text style={styles.scoreLabel}>Live Score</Text>
          <Text style={styles.scoreValue}>{score}</Text>
          <Text style={styles.eventsCount}>{events.length} events detected</Text>
        </View>
      </View>

      {noSensors && (
        <View style={styles.warn}>
          <Text style={styles.warnText}>
            ⚠️ Motion sensors unavailable on this device/emulator. Run on a physical phone to detect
            events.
          </Text>
        </View>
      )}

      <LiveSensorPanel snapshot={snapshot} availability={availability} />

      <Text style={styles.feedTitle}>Event Feed</Text>
      <FlatList
        data={events}
        keyExtractor={(e) => e.id}
        style={styles.feed}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <EventFeedItem event={item} />}
        ListEmptyComponent={
          <Text style={styles.empty}>No risky events yet — drive smoothly to keep it that way! 🌟</Text>
        }
      />

      <AppButton title="■  End Drive" variant="danger" onPress={endDrive} />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  recording: { flexDirection: 'row', alignItems: 'center' },
  recDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.danger, marginRight: spacing.sm },
  recText: { color: colors.danger, fontWeight: '800', letterSpacing: 1, fontSize: font.small },
  timer: { color: colors.text, fontSize: font.h2, fontWeight: '800', fontVariant: ['tabular-nums'] },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  topStats: { flex: 1, marginLeft: spacing.lg },
  scoreLabel: { color: colors.textMuted, fontSize: font.small, textTransform: 'uppercase', letterSpacing: 0.5 },
  scoreValue: { color: colors.text, fontSize: 44, fontWeight: '900' },
  eventsCount: { color: colors.textMuted, fontSize: font.small },
  warn: {
    backgroundColor: '#3A2417',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.warning,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  warnText: { color: colors.warning, fontSize: font.small, lineHeight: 18 },
  feedTitle: {
    color: colors.text,
    fontSize: font.h3,
    fontWeight: '700',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  feed: { flex: 1, marginBottom: spacing.md },
  empty: { color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: spacing.lg },
});
