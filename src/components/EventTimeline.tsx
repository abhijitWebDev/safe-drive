import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { colors, EVENT_VISUALS, font, spacing } from '../theme';
import { DrivingEvent } from '../types';
import { formatDuration } from '../utils/format';

interface Props {
  events: DrivingEvent[];
  durationMs: number;
  width: number;
}

/** Plots each detected event as a colored marker along the drive's timeline. */
export const EventTimeline: React.FC<Props> = ({ events, durationMs, width }) => {
  const height = 64;
  const padX = 8;
  const axisY = height / 2;
  const usable = Math.max(1, width - padX * 2);
  const span = Math.max(1, durationMs);

  return (
    <View>
      <Svg width={width} height={height}>
        <Line x1={padX} y1={axisY} x2={width - padX} y2={axisY} stroke={colors.border} strokeWidth={2} />
        {events.map((e) => {
          const x = padX + (Math.min(e.elapsedMs, span) / span) * usable;
          return (
            <Circle
              key={e.id}
              cx={x}
              cy={axisY}
              r={6}
              fill={EVENT_VISUALS[e.type].color}
              stroke={colors.bg}
              strokeWidth={2}
            />
          );
        })}
      </Svg>
      <View style={styles.axisLabels}>
        <Text style={styles.tick}>0:00</Text>
        <Text style={styles.tick}>{formatDuration(durationMs)}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  axisLabels: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.sm },
  tick: { color: colors.textMuted, fontSize: font.tiny },
});
