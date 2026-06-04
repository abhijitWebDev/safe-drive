import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { AppButton } from '../components/AppButton';
import { StatTile } from '../components/StatTile';
import { useDrive } from '../context/DriveContext';
import { averageScore } from '../storage/driveStorage';
import { colors, font, radius, ratingColor, spacing } from '../theme';
import { DriveRecord } from '../types';
import { formatClock, formatDurationLong } from '../utils/format';

const HistoryRow: React.FC<{ drive: DriveRecord; onPress: () => void }> = ({ drive, onPress }) => {
  const totalEvents = drive.events.length;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.historyRow, pressed && styles.pressed]}>
      <View style={[styles.scorePill, { borderColor: ratingColor(drive.rating) }]}>
        <Text style={[styles.scorePillText, { color: ratingColor(drive.rating) }]}>{drive.score}</Text>
      </View>
      <View style={styles.historyBody}>
        <Text style={styles.historyDate}>{formatClock(drive.startedAt)}</Text>
        <Text style={styles.historyMeta}>
          {formatDurationLong(drive.durationMs)} · {totalEvents} events · {drive.rating}
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
};

export const DashboardScreen: React.FC = () => {
  const { drives, startDrive, viewDrive } = useDrive();

  const avg = useMemo(() => averageScore(drives), [drives]);
  const best = useMemo(
    () => (drives.length ? Math.max(...drives.map((d) => d.score)) : null),
    [drives]
  );

  return (
    <ScreenContainer>
      <FlatList
        data={drives}
        keyExtractor={(d) => d.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        ListHeaderComponent={
          <View>
            <Text style={styles.brand}>🚗 Safe Drive</Text>
            <Text style={styles.tagline}>Sensor-based driving safety scoring</Text>

            <View style={styles.hero}>
              <Text style={styles.heroEmoji}>🛡️</Text>
              <Text style={styles.heroText}>
                Mount your phone, tap start, and drive. We analyze the accelerometer, gyroscope, and
                light sensor in real time to score your driving.
              </Text>
            </View>

            <AppButton title="▶  Start Drive" onPress={startDrive} style={{ marginBottom: spacing.lg }} />

            <View style={styles.statsRow}>
              <StatTile label="Drives" value={`${drives.length}`} />
              <StatTile
                label="Avg Score"
                value={avg !== null ? `${avg}` : '—'}
                accent={colors.primary}
              />
              <StatTile
                label="Best"
                value={best !== null ? `${best}` : '—'}
                accent={colors.success}
              />
            </View>

            <Text style={styles.sectionTitle}>
              {drives.length ? 'Drive History' : 'No drives yet'}
            </Text>
          </View>
        }
        renderItem={({ item }) => <HistoryRow drive={item} onPress={() => viewDrive(item)} />}
        ListEmptyComponent={
          <Text style={styles.empty}>Your completed drives and scores will appear here.</Text>
        }
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  brand: { color: colors.text, fontSize: font.h1, fontWeight: '900', marginTop: spacing.sm },
  tagline: { color: colors.textMuted, fontSize: font.body, marginBottom: spacing.lg },
  hero: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroEmoji: { fontSize: 34, marginRight: spacing.md },
  heroText: { flex: 1, color: colors.textMuted, fontSize: font.small, lineHeight: 20 },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl },
  sectionTitle: {
    color: colors.text,
    fontSize: font.h3,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  pressed: { opacity: 0.8 },
  scorePill: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scorePillText: { fontSize: font.h3, fontWeight: '800' },
  historyBody: { flex: 1, marginLeft: spacing.md },
  historyDate: { color: colors.text, fontSize: font.body, fontWeight: '600' },
  historyMeta: { color: colors.textMuted, fontSize: font.small, marginTop: 2 },
  chevron: { color: colors.textMuted, fontSize: 26, marginLeft: spacing.sm },
  empty: { color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: spacing.lg },
});
