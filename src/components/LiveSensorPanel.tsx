import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../theme';
import { SensorAvailability } from '../sensors/SensorManager';
import { SensorSnapshot } from '../types';

interface Props {
  snapshot: SensorSnapshot;
  availability: SensorAvailability;
}

interface RowProps {
  icon: string;
  name: string;
  value: string;
  /** 0..1 fraction for the activity bar. */
  level: number;
  color: string;
  available: boolean;
}

const SensorRow: React.FC<RowProps> = ({ icon, name, value, level, color, available }) => (
  <View style={styles.row}>
    <Text style={styles.icon}>{icon}</Text>
    <View style={styles.rowBody}>
      <View style={styles.rowHead}>
        <Text style={styles.name}>{name}</Text>
        <Text style={[styles.value, !available && styles.muted]}>
          {available ? value : 'n/a'}
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(100, Math.max(0, level * 100))}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  </View>
);

/** Live readout of the three taught sensors during an active drive. */
export const LiveSensorPanel: React.FC<Props> = ({ snapshot, availability }) => {
  const { accel, gyro, light } = snapshot;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Live Sensors</Text>
      <SensorRow
        icon="📈"
        name="Accelerometer"
        value={`${accel.magnitude.toFixed(2)} g`}
        level={accel.magnitude / 2}
        color={colors.primary}
        available={availability.accelerometer}
      />
      <SensorRow
        icon="🧭"
        name="Gyroscope"
        value={`${gyro.magnitude.toFixed(2)} rad/s`}
        level={gyro.magnitude / 4}
        color={colors.accent}
        available={availability.gyroscope}
      />
      <SensorRow
        icon="💡"
        name="Light Sensor"
        value={light !== null ? `${Math.round(light)} lux` : 'n/a'}
        level={light !== null ? Math.min(1, light / 1000) : 0}
        color={colors.warning}
        available={availability.light}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  title: { color: colors.text, fontSize: font.h3, fontWeight: '700', marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  icon: { fontSize: 18, width: 26, textAlign: 'center' },
  rowBody: { flex: 1, marginLeft: spacing.sm },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  name: { color: colors.textMuted, fontSize: font.small },
  value: { color: colors.text, fontSize: font.small, fontWeight: '700', fontVariant: ['tabular-nums'] },
  muted: { color: colors.textMuted },
  track: { height: 6, backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill },
});
