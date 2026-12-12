import React, { useId } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Path,
  Circle,
  Ellipse,
  G,
  ClipPath,
  Text as SvgText,
} from 'react-native-svg';
import { getSmoothPressureColor } from './FootDiagram';

/**
 * The new visual language's insole: translucent gel, a lit rim, recessed
 * sensor pads and a live centre of pressure. This is the native counterpart of
 * the Stageshow scene's insole; it uses the same foot path, zone centres and
 * pressure colours as the rest of the app.
 */

const SOLE = `
  M 70 268
  C 48 268 34 254 34 226
  C 34 198 38 165 36 138
  C 34 112 27 92 28 70
  C 29 48 40 30 56 23
  C 82 16 104 19 113 33
  C 119 43 116 58 114 73
  C 112 92 104 112 102 135
  C 100 162 106 190 106 226
  C 106 254 92 268 70 268
  Z
`;

const ZONES = [
  { x: 70, y: 232 }, // heel
  { x: 44, y: 158 }, // lateral arch
  { x: 94, y: 88 }, // 1st metatarsal head
  { x: 44, y: 98 }, // 4th–5th metatarsal heads
];

function centroid(values) {
  let total = 0;
  let x = 0;
  let y = 0;
  ZONES.forEach((zone, i) => {
    const v = Math.max(0, Number(values[i]) || 0);
    total += v;
    x += zone.x * v;
    y += zone.y * v;
  });
  if (total < 1) return { x: 70, y: 190, on: 0 };
  return { x: x / total, y: y / total, on: Math.min(1, total / 2600) };
}

export default function GlassInsole({ side = 'L', values = [0, 0, 0, 0], width = 112, height = 282 }) {
  const raw = useId().replace(/:/g, '');
  const prefix = `glass-insole-${side}-${raw}`;
  const cop = centroid(values);
  const mirror = side === 'R';
  return (
    <View style={[styles.wrap, { width, height }]}>
      <Svg viewBox="20 14 104 264" width={width} height={height}>
        <Defs>
          <LinearGradient id={`${prefix}-top`} x1="22%" y1="4%" x2="76%" y2="100%">
            <Stop offset="0" stopColor="#cfdeeb" />
            <Stop offset="0.38" stopColor="#a9bfd2" />
            <Stop offset="0.76" stopColor="#7e98af" />
            <Stop offset="1" stopColor="#5e7891" />
          </LinearGradient>
          <LinearGradient id={`${prefix}-gel`} x1="30%" y1="0%" x2="70%" y2="100%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="0.2" />
            <Stop offset="0.55" stopColor="#dfeaf6" stopOpacity="0.05" />
            <Stop offset="1" stopColor="#4d6b85" stopOpacity="0.3" />
          </LinearGradient>
          <LinearGradient id={`${prefix}-metal`} x1="16%" y1="0%" x2="84%" y2="100%">
            <Stop offset="0" stopColor="#b3c0cc" />
            <Stop offset="0.38" stopColor="#65727e" />
            <Stop offset="0.7" stopColor="#333c45" />
            <Stop offset="1" stopColor="#1f262d" />
          </LinearGradient>
          <RadialGradient id={`${prefix}-heel`} cx="50%" cy="30%" r="70%">
            <Stop offset="0" stopColor="#1d3347" stopOpacity="0.4" />
            <Stop offset="0.62" stopColor="#1d3347" stopOpacity="0.09" />
            <Stop offset="1" stopColor="#1d3347" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`${prefix}-gloss`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={`${prefix}-rimlight`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
            <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0.16" />
            <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={`${prefix}-rimshade`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor="#0a1722" stopOpacity="0" />
            <Stop offset="0.5" stopColor="#0a1722" stopOpacity="0.16" />
            <Stop offset="1" stopColor="#0a1722" stopOpacity="0.42" />
          </LinearGradient>
          {ZONES.map((_, i) => {
            const v = Math.max(0, Number(values[i]) || 0);
            const n = Math.min(1, v / 3200);
            const color = getSmoothPressureColor(v);
            return (
              <RadialGradient key={i} id={`${prefix}-glow-${i}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={color} stopOpacity={0.34 + n * 0.26} />
                <Stop offset="42%" stopColor={color} stopOpacity={0.14 + n * 0.2} />
                <Stop offset="100%" stopColor={color} stopOpacity="0" />
              </RadialGradient>
            );
          })}
          <ClipPath id={`${prefix}-clip`}>
            <Path d={SOLE} />
          </ClipPath>
        </Defs>

        <G transform={mirror ? 'translate(144 0) scale(-1 1)' : undefined}>
          {/* contact shadow, no blur available in the native SVG renderer */}
          <Ellipse cx="70" cy="271" rx="56" ry="7" fill="#000000" opacity="0.18" />
          <Ellipse cx="70" cy="269" rx="39" ry="4" fill="#000000" opacity="0.32" />

          {/* side wall + gel top */}
          <Path d={SOLE} transform="translate(0 3.4)" fill="#1b2c3c" opacity="0.95" />
          <Path d={SOLE} transform="translate(0 1.6)" fill="#4a6175" opacity="0.7" />
          <Path d={SOLE} fill={`url(#${prefix}-top)`} stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" />
          <Path d={SOLE} fill="none" stroke={`url(#${prefix}-rimlight)`} strokeWidth="1.2" />
          <Path d={SOLE} fill="none" stroke={`url(#${prefix}-rimshade)`} strokeWidth="1.6" />

          <G clipPath={`url(#${prefix}-clip)`}>
            <Path
              d={SOLE}
              transform="translate(70 140) scale(0.9) translate(-70 -140)"
              fill={`url(#${prefix}-gel)`}
              stroke="#ffffff"
              strokeOpacity="0.34"
              strokeWidth="0.7"
            />
            <Ellipse cx="70" cy="230" rx="35" ry="29" fill={`url(#${prefix}-heel)`} />
            <Path d="M 40 236 Q 70 258 100 236" fill="none" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="1.1" />
            <Path d="M 85 207 C 94 185 95 158 89 132" fill="none" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="1.5" />
            <Path d="M 81 212 C 88 190 90 162 85 140" fill="none" stroke="#2c4257" strokeOpacity="0.2" strokeWidth="1.6" />
            <Path d="M 38 120 C 58 110 83 108 104 118" fill="none" stroke="#2c4257" strokeOpacity="0.13" strokeWidth="1.4" />
            <Path d="M 39 121.4 C 58 111.4 82 109.4 103 119.4" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.9" />
            <Ellipse cx="46" cy="72" rx="21" ry="54" transform="rotate(-12 46 72)" fill={`url(#${prefix}-gloss)`} opacity="0.34" />

            {ZONES.map((zone, i) => (
              <Circle key={`glow-${i}`} cx={zone.x} cy={zone.y} r="50" fill={`url(#${prefix}-glow-${i})`} />
            ))}
          </G>

          {/* sensor pads */}
          {ZONES.map((zone, i) => {
            const color = getSmoothPressureColor(Number(values[i]) || 0);
            return (
              <G key={`pad-${i}`}>
                <Circle cx={zone.x} cy={zone.y} r="11.2" fill="none" stroke={color} strokeOpacity="0.22" strokeWidth="1.2" />
                <Circle cx={zone.x} cy={zone.y} r="8" fill={`url(#${prefix}-metal)`} stroke="#eaf4ff" strokeOpacity="0.38" strokeWidth="0.5" />
                <Circle cx={zone.x} cy={zone.y} r="6.55" fill="#0a141e" opacity="0.32" />
                <Circle cx={zone.x} cy={zone.y} r="6" fill={color} />
                <Circle cx={zone.x} cy={zone.y} r="2.2" fill="#ffffff" opacity="0.07" />
                <Path
                  d="M -5.9 -4.8 A 7.6 7.6 0 0 1 -2.2 -7.2"
                  transform={`translate(${zone.x} ${zone.y})`}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.46"
                  strokeWidth="0.7"
                  strokeLinecap="round"
                />
              </G>
            );
          })}

          {/* centre of pressure */}
          <G transform={`translate(${cop.x} ${cop.y})`} opacity={0.34 + cop.on * 0.58}>
            <Circle r="10" fill="#6ff3c6" opacity="0.16" />
            <Circle r="5.4" fill="none" stroke="#8ff8d8" strokeOpacity="0.8" strokeWidth="0.9" />
            <Circle r="2.2" fill="#f4fffb" />
          </G>
        </G>

        <SvgText
          x="70"
          y="259"
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          letterSpacing="1"
          fill="#263d53"
          opacity="0.34"
        >
          {side}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexShrink: 0,
  },
});
