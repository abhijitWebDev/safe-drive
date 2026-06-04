import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, font, ratingColor } from '../theme';
import { ratingForScore } from '../scoring/scoreCalculator';

interface Props {
  score: number;
  size?: number;
  strokeWidth?: number;
  /** Hide the rating word (used for the small live gauge). */
  hideRating?: boolean;
}

/** Circular score gauge (0–100) drawn with SVG; color reflects the safety band. */
export const ScoreGauge: React.FC<Props> = ({ score, size = 220, strokeWidth = 18, hideRating }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const rating = ratingForScore(clamped);
  const color = ratingColor(rating);
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const dashoffset = circumference * (1 - clamped / 100);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {/* Track */}
        <Circle cx={cx} cy={cy} r={r} stroke={colors.surfaceAlt} strokeWidth={strokeWidth} fill="none" />
        {/* Progress arc, starting at 12 o'clock */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashoffset}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Text style={[styles.score, { fontSize: size * 0.3 }]}>{Math.round(clamped)}</Text>
        {!hideRating && <Text style={[styles.rating, { color }]}>{rating}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  score: { color: colors.text, fontWeight: '900' },
  rating: { fontSize: font.h3, fontWeight: '700', marginTop: -4 },
});
