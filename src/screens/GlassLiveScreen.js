import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useGait } from '../context/GaitContext';
import { useBLE } from '../context/BLEContext';
import { GAIT_CLASSES } from '../utils/constants';
import { getSmoothPressureColor } from '../components/FootDiagram';
import { formatNumber } from '../utils/formatters';
import GlassInsole from '../components/GlassInsole';
import GlassWaveform from '../components/GlassWaveform';
import {
  GlassCard,
  GlassHeader,
  GlassIconButton,
  GlassPill,
  GlassScreen,
  GlassSegmented,
} from '../components/GlassUI';
import { G, font, mono } from '../theme/glass';

const CHANNELS = [
  { key: 'heel', label: 'Heel', zone: 0 },
  { key: 'mid', label: 'Midfoot', zone: 1 },
  { key: 'fmed', label: 'F-Medial', zone: 2 },
  { key: 'flat', label: 'F-Lateral', zone: 3 },
];

const FOOT_OPTIONS = [
  { key: 'left', label: 'Left' },
  { key: 'both', label: 'Both' },
  { key: 'right', label: 'Right' },
];

const MODE_OPTIONS = [
  { key: 'force', label: 'Force' },
  { key: 'motion', label: 'Motion' },
];

function CardHead({ title, subtitle, right }) {
  return (
    <View style={styles.cardHead}>
      <View style={styles.cardHeadText}>
        <Text style={styles.cardTitle}>{title}</Text>
        {subtitle ? <Text style={styles.cardSub}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.cardHeadRight}>{right}</View> : null}
    </View>
  );
}

export default function GlassLiveScreen() {
  const gait = useGait();
  const ble = useBLE();
  const { latestLeft, latestRight, recentHistory = [], modelName } = gait;
  const { isDemoMode, isUsbPreview, leftStatus, rightStatus } = ble;
  const { width } = useWindowDimensions();

  const [selectedFoot, setSelectedFoot] = useState('left');
  const [chartMode, setChartMode] = useState('force');
  const [isPaused, setIsPaused] = useState(false);
  const [frozen, setFrozen] = useState(null);

  useEffect(() => {
    if (!isPaused) setFrozen(null);
  }, [isPaused]);

  const shownLeft = isPaused ? frozen?.left : latestLeft;
  const shownRight = isPaused ? frozen?.right : latestRight;
  const shownHistory = isPaused ? frozen?.history || [] : recentHistory;
  const togglePause = () => {
    if (!isPaused) {
      setFrozen({ left: latestLeft, right: latestRight, history: recentHistory });
    }
    setIsPaused(value => !value);
  };

  const leftFsr = Array.isArray(shownLeft?.fsr) ? shownLeft.fsr : [0, 0, 0, 0];
  const rightFsr = Array.isArray(shownRight?.fsr) ? shownRight.fsr : [0, 0, 0, 0];
  const hasLeft = Boolean(shownLeft);
  const hasRight = Boolean(shownRight);

  const sumL = leftFsr.reduce((a, b) => a + (Number(b) || 0), 0);
  const sumR = rightFsr.reduce((a, b) => a + (Number(b) || 0), 0);
  const total = sumL + sumR;
  const shareLeft = total > 0 ? Math.max(2, Math.min(98, Math.round((sumL / total) * 100))) : 50;

  const both = selectedFoot === 'both';
  const contentW = Math.max(220, width - 72);
  const insoleW = both
    ? Math.max(92, Math.min(130, Math.floor((contentW - 20) / 2)))
    : Math.max(110, Math.min(164, Math.floor(contentW * 0.55)));
  const insoleH = Math.round(insoleW * (282 / 112));

  const live = isDemoMode || leftStatus === 'connected' || rightStatus === 'connected';
  const statusText = isPaused
    ? 'Display paused'
    : isUsbPreview
      ? (hasLeft ? 'Live USB sensor test · uncalibrated' : 'Waiting for USB sensor data')
    : isDemoMode
      ? 'Simulation telemetry'
      : live
        ? 'Streaming telemetry'
        : 'No fresh telemetry';
  const statusTone = isPaused ? 'amber' : live ? 'mint' : 'neutral';

  const dominant = shownLeft?.class || shownRight?.class || 'unknown';
  const gaitClass = GAIT_CLASSES[dominant] || GAIT_CLASSES.unknown;

  const sideForWave = selectedFoot === 'right' ? 'R' : selectedFoot === 'left' ? 'L' : 'both';

  return (
    <GlassScreen>
      <GlassHeader
        eyebrow="Biomechanics lab"
        title="Live view"
        subtitle="Sensor and motion readings"
        right={
          <GlassIconButton
            icon={isPaused ? 'play' : 'pause'}
            active={isPaused}
            label={isPaused ? 'Resume live display' : 'Pause live display'}
            onPress={togglePause}
          />
        }
      />

      <View style={styles.statusRow}>
        <GlassPill tone={statusTone} icon={isPaused ? 'pause-circle-outline' : 'access-point'}>
          {statusText}
        </GlassPill>
        <GlassPill tone="neutral">{isUsbPreview ? '4 FSR · USB test' : leftStatus === 'connected' && rightStatus === 'connected' ? '8 FSR · 50 Hz target' : '4 FSR · 50 Hz target'}</GlassPill>
      </View>

      <View style={styles.footSelector}>
        <GlassSegmented options={FOOT_OPTIONS} value={selectedFoot} onChange={setSelectedFoot} />
      </View>

      <GlassCard style={styles.plantarCard}>
        <CardHead
          title="Plantar pressure"
          subtitle="Centre of pressure and load per sole"
          right={<GlassPill tone="mint" icon="crosshairs-gps">COP</GlassPill>}
        />

        <View style={[styles.feet, { minHeight: insoleH }]}>
          {selectedFoot !== 'right' ? (
            <GlassInsole side="L" values={leftFsr} width={insoleW} height={insoleH} />
          ) : null}
          {selectedFoot !== 'left' ? (
            <GlassInsole side="R" values={rightFsr} width={insoleW} height={insoleH} />
          ) : null}
        </View>

        {both && hasLeft && hasRight ? (
          <View style={styles.balance}>
            <View style={styles.balanceLabels}>
              <Text style={styles.balanceLabel}>Left <Text style={styles.balanceValue}>{shareLeft}%</Text></Text>
              <Text style={styles.balanceLabel}>Right <Text style={styles.balanceValue}>{100 - shareLeft}%</Text></Text>
            </View>
            <View style={styles.balanceTrack}>
              <View style={[styles.balanceFill, { width: `${shareLeft}%` }]} />
              <View style={[styles.balanceNotch, { left: `${shareLeft}%` }]} />
            </View>
          </View>
        ) : (
          <Text style={styles.singleNote}>
            {both ? 'Balance unavailable without both insoles' : `${selectedFoot === 'left' ? 'Left' : 'Right'} sole · COP from the four FSRs`}
          </Text>
        )}
      </GlassCard>

      {isUsbPreview ? <GlassCard style={styles.waveCard}>
        <CardHead title="MPU6050 live readings" subtitle="USB test · acceleration in g, gyroscope in degrees/s" />
        <Text style={styles.note}>{shownLeft?.ax == null ? 'Waiting for MPU6050 readings' : `Accel X ${shownLeft.ax}  Y ${shownLeft.ay}  Z ${shownLeft.az}\nGyro X ${shownLeft.gx}  Y ${shownLeft.gy}  Z ${shownLeft.gz}`}</Text>
      </GlassCard> : null}

      <GlassCard style={styles.waveCard}>
        <CardHead
          title="Telemetry"
          subtitle="Last packets, raw values"
          right={
            <View style={styles.modeWrap}>
              <GlassSegmented options={MODE_OPTIONS} value={chartMode} onChange={setChartMode} />
            </View>
          }
        />
        <GlassWaveform
          data={shownHistory}
          side={sideForWave}
          mode={chartMode}
          height={148}
        />
        <Text style={styles.note}>
          Display only · {chartMode === 'force' ? 'sum of the four pressure channels' : 'gyro magnitude'} · no model interpretation
        </Text>
      </GlassCard>

      <GlassCard style={styles.channelCard}>
        <CardHead
          title="FSR channels"
          subtitle={isUsbPreview ? 'Measured voltage (mV)' : 'Normalized readings, 0–4095'}
          right={<GlassPill tone="neutral">L / R</GlassPill>}
        />
        <View style={styles.channelHeader}>
          <Text style={styles.channelHeaderName}>Channel</Text>
          <Text style={styles.channelHeaderValue}>L</Text>
          <Text style={styles.channelHeaderValue}>R</Text>
        </View>
        {CHANNELS.map(channel => {
          const l = Number(leftFsr[channel.zone]) || 0;
          const r = Number(rightFsr[channel.zone]) || 0;
          const color = getSmoothPressureColor(Math.max(l, r));
          return (
            <View key={channel.key}>
              <View style={styles.channelRow}>
                <View style={[styles.channelDot, { backgroundColor: color }]} />
                <Text style={styles.channelName}>{channel.label}</Text>
                <Text style={styles.channelValue}>{hasLeft ? formatNumber(isUsbPreview ? shownLeft.fsrMv[channel.zone] : l) : '—'}</Text>
                <Text style={styles.channelValue}>{hasRight ? formatNumber(r) : '—'}</Text>
              </View>
              <View style={styles.channelDivider} />
            </View>
          );
        })}
      </GlassCard>

      <GlassCard style={styles.modelCard}>
        <CardHead
          title="Research model"
          subtitle={modelName || 'No trained model installed'}
          right={
            <GlassPill
              tone={dominant === 'unknown' ? 'neutral' : dominant === 'normal' || dominant === 'standing' ? 'green' : 'amber'}
            >
              {gaitClass.label}
            </GlassPill>
          }
        />
        <Text style={styles.modelNote}>
          {dominant === 'unknown'
            ? 'A class appears only after a trained model produces a valid result on calibrated telemetry. No result is being invented here.'
            : 'Model output shown for research review. This is not a diagnosis.'}
        </Text>
        <View style={styles.factRow}>
          <MaterialCommunityIcons name="battery-off-outline" size={13} color={G.faint} />
          <Text style={styles.factText}>Battery level, RSSI and latency are not reported by this hardware.</Text>
        </View>
      </GlassCard>

      <Text style={styles.footnote}>
        GaitSense research prototype · not a medical device · no clinical accuracy is claimed.
      </Text>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: -2,
  },
  footSelector: { marginTop: 12 },
  plantarCard: { marginTop: 12 },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardHeadText: { flex: 1, minWidth: 0 },
  cardHeadRight: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  cardTitle: {
    color: G.text,
    fontFamily: font,
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  cardSub: {
    color: G.faint,
    fontFamily: font,
    fontSize: 10.5,
    marginTop: 2,
  },
  feet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginTop: 10,
  },
  balance: { marginTop: 10 },
  balanceLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceLabel: {
    color: G.muted,
    fontFamily: font,
    fontSize: 10.5,
    fontWeight: '500',
  },
  balanceValue: { color: G.text, fontWeight: '700' },
  balanceTrack: {
    height: 4,
    marginTop: 5,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: '#4b6885',
  },
  balanceFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#83cff4',
  },
  balanceNotch: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(4,10,16,0.5)',
  },
  singleNote: {
    marginTop: 8,
    color: G.faint,
    fontFamily: font,
    fontSize: 10.5,
    textAlign: 'center',
  },
  waveCard: { marginTop: 12 },
  modeWrap: { width: 148 },
  note: {
    marginTop: 8,
    color: G.faint,
    fontFamily: font,
    fontSize: 10,
    lineHeight: 14,
  },
  channelCard: { marginTop: 12 },
  channelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 2,
  },
  channelHeaderName: {
    flex: 1,
    paddingLeft: 15,
    color: G.faint,
    fontFamily: font,
    fontSize: 9.5,
    letterSpacing: 0.3,
  },
  channelHeaderValue: {
    width: 54,
    textAlign: 'right',
    color: G.faint,
    fontFamily: font,
    fontSize: 9.5,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    gap: 8,
  },
  channelDot: { width: 7, height: 7, borderRadius: 4 },
  channelName: {
    flex: 1,
    color: G.muted,
    fontFamily: font,
    fontSize: 11.5,
    fontWeight: '500',
  },
  channelValue: {
    width: 54,
    textAlign: 'right',
    color: G.text,
    fontFamily: mono,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  channelDivider: { height: 1, backgroundColor: G.lineFaint, marginLeft: 15 },
  modelCard: { marginTop: 12 },
  modelNote: {
    color: G.muted,
    fontFamily: font,
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: 10,
  },
  factRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 10,
  },
  factText: {
    flex: 1,
    color: G.faint,
    fontFamily: font,
    fontSize: 10,
    lineHeight: 14,
  },
  footnote: {
    marginTop: 18,
    color: G.faint,
    fontFamily: font,
    fontSize: 9.5,
    textAlign: 'center',
    lineHeight: 14,
  },
});
