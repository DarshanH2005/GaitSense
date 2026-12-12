import React, { useId, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Line, Stop, Circle } from 'react-native-svg';
import { G } from '../theme/glass';

/**
 * A live telemetry trace. It plots only packets that actually arrived; when the
 * stream is empty it draws a quiet baseline rather than invented data.
 */
export default function GlassWaveform({ data = [], side = 'both', mode = 'force', height = 150 }) {
  const raw = useId().replace(/:/g, '');
  const gradientId = `wave-${raw}`;
  const [width, setWidth] = useState(0);

  const series = useMemo(() => {
    const packets = (data || []).filter(packet => side === 'both' || packet.side === side).slice(-90);
    if (!packets.length) return [];
    return packets.map(packet => {
      if (mode === 'motion') {
        const gx = Number(packet.gx) || 0;
        const gy = Number(packet.gy) || 0;
        const gz = Number(packet.gz) || 0;
        return Math.hypot(gx, gy, gz);
      }
      return (packet.fsr || [0, 0, 0, 0]).reduce((a, b) => a + (Number(b) || 0), 0);
    });
  }, [data, side, mode]);

  const peak = Math.max(1, ...series);
  const pad = 14;
  const plotW = Math.max(0, width);
  const plotH = Math.max(0, height);
  const points = series.map((value, index) => ({
    x: series.length <= 1 ? 0 : (index / (series.length - 1)) * plotW,
    y: plotH - pad - (value / peak) * (plotH - pad * 2),
  }));
  const line = points.length
    ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    : '';
  const area = points.length ? `${line} L ${plotW} ${plotH - pad} L 0 ${plotH - pad} Z` : '';
  const last = points[points.length - 1];
  const color = mode === 'motion' ? G.cyan : G.mint;

  return (
    <View style={{ height }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.26" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map(level => (
            <Line
              key={level}
              x1="0"
              x2={width}
              y1={pad + (plotH - pad * 2) * level}
              y2={pad + (plotH - pad * 2) * level}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
          ))}
          <Line x1="0" x2={width} y1={plotH - pad} y2={plotH - pad} stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
          {area ? <Path d={area} fill={`url(#${gradientId})`} /> : null}
          {line ? <Path d={line} fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /> : null}
          {last ? (
            <>
              <Circle cx={last.x} cy={last.y} r="7" fill={color} opacity="0.14" />
              <Circle cx={last.x} cy={last.y} r="2.4" fill={color} />
            </>
          ) : null}
        </Svg>
      ) : null}
      {!series.length ? (
        <Text style={styles.waiting}>
          {mode === 'motion' ? 'Waiting for motion samples' : 'Waiting for force samples'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '44%',
    textAlign: 'center',
    color: G.faint,
    fontSize: 11.5,
  },
});
