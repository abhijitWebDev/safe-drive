import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, font, radius, spacing } from '../theme';

interface Props {
  label: string;
  value: string;
  accent?: string;
  style?: ViewStyle;
}

/** A compact labelled metric tile used across the dashboard and summary. */
export const StatTile: React.FC<Props> = ({ label, value, accent = colors.text, style }) => (
  <View style={[styles.tile, style]}>
    <Text style={[styles.value, { color: accent }]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={styles.label}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 72,
    justifyContent: 'center',
  },
  value: { fontSize: font.h2, fontWeight: '800' },
  label: { fontSize: font.tiny, color: colors.textMuted, marginTop: spacing.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
});
