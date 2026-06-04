import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { AppButton } from '../components/AppButton';
import { ScoreGauge } from '../components/ScoreGauge';
import { StatTile } from '../components/StatTile';
import { EventBreakdown } from '../components/EventBreakdown';
import { EventTimeline } from '../components/EventTimeline';
import { EventFeedItem } from '../components/EventFeedItem';
import { useDrive } from '../context/DriveContext';
import { generateFeedback } from '../feedback/generateFeedback';
import { colors, font, radius, spacing } from '../theme';
import { formatDurationLong } from '../utils/format';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

export const SummaryScreen: React.FC = () => {
  const { summaryDrive, drives, goToDashboard } = useDrive();
  const { width } = useWindowDimensions();

  const feedback = useMemo(() => (summaryDrive ? generateFeedback(summaryDrive) : null), [summaryDrive]);

  // Compare against the user's OTHER drives.
  const comparison = useMemo(() => {
    if (!summaryDrive) return null;
    const others = drives.filter((d) => d.id !== summaryDrive.id);
    if (others.length === 0) return null;
    const avg = Math.round(others.reduce((s, d) => s + d.score, 0) / others.length);
    return { avg, delta: summaryDrive.score - avg };
  }, [summaryDrive, drives]);

  if (!summaryDrive || !feedback) {
    return (
      <ScreenContainer>
        <Text style={styles.sectionTitle}>No drive selected.</Text>
        <AppButton title="Back to Dashboard" onPress={goToDashboard} />
      </ScreenContainer>
    );
  }

  const d = summaryDrive;
  const timelineWidth = width - spacing.lg * 2 - spacing.lg * 2; // screen padding + card padding

  return (
    <ScreenContainer>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <Text style={styles.heading}>Drive Summary</Text>

        <View style={styles.gaugeWrap}>
          <ScoreGauge score={d.score} size={220} />
        </View>

        <View style={styles.headlineCard}>
          <Text style={styles.headline}>{feedback.headline}</Text>
        </View>

        <View style={styles.statsRow}>
          <StatTile label="Duration" value={formatDurationLong(d.durationMs)} />
          <StatTile label="Total Events" value={`${d.events.length}`} accent={colors.warning} />
        </View>
        <View style={[styles.statsRow, { marginTop: spacing.sm }]}>
          <StatTile label="Peak Accel" value={`${d.maxAccelG.toFixed(2)} g`} />
          <StatTile label="Peak Rotation" value={`${d.maxGyroRad.toFixed(2)}`} accent={colors.accent} />
          <StatTile
            label={d.nightDriving ? 'Night Drive' : 'Avg Light'}
            value={d.avgLightLux !== null ? `${d.avgLightLux} lux` : 'n/a'}
            accent={d.nightDriving ? colors.primary : colors.text}
          />
        </View>

        <Section title="Event Breakdown">
          <View style={styles.card}>
            <EventBreakdown counts={d.eventCounts} />
          </View>
        </Section>

        {d.events.length > 0 && (
          <Section title="Event Timeline">
            <View style={styles.card}>
              <EventTimeline events={d.events} durationMs={d.durationMs} width={timelineWidth} />
            </View>
          </Section>
        )}

        <Section title="🤖 AI Feedback">
          <View style={styles.card}>
            {feedback.tips.map((tip, i) => (
              <Text key={i} style={[styles.tip, i < feedback.tips.length - 1 && styles.tipGap]}>
                {tip}
              </Text>
            ))}
          </View>
        </Section>

        {comparison && (
          <Section title="Compared to Your History">
            <View style={styles.card}>
              <Text style={styles.compareText}>
                Your average is <Text style={styles.bold}>{comparison.avg}</Text>. This drive is{' '}
                <Text
                  style={[
                    styles.bold,
                    { color: comparison.delta >= 0 ? colors.success : colors.danger },
                  ]}
                >
                  {comparison.delta >= 0 ? `+${comparison.delta}` : comparison.delta}
                </Text>{' '}
                vs. average.
              </Text>
            </View>
          </Section>
        )}

        {d.events.length > 0 && (
          <Section title="All Events">
            {d.events.map((e) => (
              <EventFeedItem key={e.id} event={e} />
            ))}
          </Section>
        )}

        <AppButton title="Done" onPress={goToDashboard} style={{ marginTop: spacing.md }} />
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  heading: { color: colors.text, fontSize: font.h1, fontWeight: '900', marginVertical: spacing.md },
  gaugeWrap: { alignItems: 'center', marginBottom: spacing.lg },
  headlineCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  headline: { color: colors.text, fontSize: font.body, lineHeight: 22, textAlign: 'center' },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  section: { marginTop: spacing.xl },
  sectionTitle: { color: colors.text, fontSize: font.h3, fontWeight: '700', marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  tip: { color: colors.textMuted, fontSize: font.small, lineHeight: 20 },
  tipGap: { marginBottom: spacing.md },
  compareText: { color: colors.textMuted, fontSize: font.body, lineHeight: 22 },
  bold: { color: colors.text, fontWeight: '800' },
});
