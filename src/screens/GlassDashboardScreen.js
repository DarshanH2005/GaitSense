import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useGait } from '../context/GaitContext';
import { useBLE } from '../context/BLEContext';
import { GAIT_CLASSES } from '../utils/constants';
import { formatNumber, formatTime } from '../utils/formatters';
import GlassInsole from '../components/GlassInsole';
import { GlassBackdrop, useGlassStatusBar } from '../components/GlassUI';

/**
 * GaitSense, revamped: the "tactile glass" live screen.
 *
 * The one physical object is the pair of gel insoles; the surrounding card,
 * metrics and dock are dark glass. The live data comes from the real GaitContext
 * and BLEContext (demo mode flows through the same path as hardware).
 */

function Metric({ label, value, unit, first }) {
  return (
    <View style={[styles.metric, !first && styles.metricDivider]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricLine}>
        <Text style={styles.metricValue}>{value}</Text>
        {unit ? <Text style={styles.metricUnit}>{unit}</Text> : null}
      </View>
    </View>
  );
}

function QuickAction({ icon, label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
    >
      <MaterialCommunityIcons name={icon} size={17} color="#b9cee2" />
      <Text style={styles.actionLabel} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export default function GlassDashboardScreen({ navigation }) {
  const gait = useGait();
  const ble = useBLE();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const {
    latestLeft,
    latestRight,
    todayStats,
    sessionDuration = 0,
    calibrateSensors,
  } = gait;
  const { isDemoMode, isUsbPreview, leftStatus, rightStatus } = ble;

  const leftFsr = Array.isArray(latestLeft?.fsr) ? latestLeft.fsr : [0, 0, 0, 0];
  const rightFsr = Array.isArray(latestRight?.fsr) ? latestRight.fsr : [0, 0, 0, 0];
  const sumL = leftFsr.reduce((a, b) => a + (Number(b) || 0), 0);
  const sumR = rightFsr.reduce((a, b) => a + (Number(b) || 0), 0);
  const total = sumL + sumR;
  const shareLeft = total > 0 ? Math.max(2, Math.min(98, Math.round((sumL / total) * 100))) : 50;

  const cardWidth = width - 40;
  const contentWidth = cardWidth - 32;
  const insoleW = Math.max(84, Math.min(130, Math.floor((contentWidth - 20) / 2)));
  const insoleH = Math.round(insoleW * (282 / 112));
  const cardH = insoleH + 94;

  const [trackW, setTrackW] = useState(0);
  const barValue = useRef(new Animated.Value(shareLeft)).current;
  useEffect(() => {
    Animated.timing(barValue, {
      toValue: shareLeft,
      duration: 420,
      useNativeDriver: false,
    }).start();
  }, [shareLeft, barValue]);
  const fillW = trackW > 0
    ? barValue.interpolate({ inputRange: [0, 100], outputRange: [0, trackW] })
    : 0;
  const notchLeft = trackW > 0
    ? barValue.interpolate({ inputRange: [0, 100], outputRange: [0, Math.max(0, trackW - 1.5)] })
    : 0;

  const bothLive = leftStatus === 'connected' && rightStatus === 'connected';
  const anyLive = leftStatus === 'connected' || rightStatus === 'connected';
  const streamText = isUsbPreview
    ? (latestLeft ? 'Live USB sensor test · uncalibrated' : 'Waiting for USB sensor data')
    : isDemoMode
    ? 'Simulation telemetry'
    : bothLive
      ? 'Both insoles streaming'
      : anyLive
        ? 'One insole streaming'
        : 'Waiting for insoles';
  const liveDot = isDemoMode || anyLive;

  const dominant = todayStats?.dominantClass || 'unknown';
  const gaitClass = GAIT_CLASSES[dominant] || GAIT_CLASSES.unknown;

  const dateLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const symmetry = todayStats?.symmetryScore;
  const steps = todayStats?.totalSteps || 0;
  const active = sessionDuration || 0;

  useGlassStatusBar();

  const handleTare = async () => {
    try {
      await calibrateSensors(bothLive ? 'both' : leftStatus === 'connected' ? 'L' : 'R');
      Alert.alert(
        'Tare command sent',
        'Keep both insoles unloaded. Calibration is confirmed only when fresh telemetry reports calibrated.',
      );
    } catch (e) {
      Alert.alert('Unable to tare', e.message);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <GlassBackdrop />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.head}>
          <Text style={styles.wordmark}>GaitSense</Text>
          <View style={styles.capsule}>
            <View style={styles.capsuleCell}>
              <Text style={styles.capsuleKey}>L</Text>
              <Text style={styles.capsuleValue}>
                {leftStatus === 'connected' ? (isDemoMode ? 'sim' : 'live') : 'off'}
              </Text>
            </View>
            <View style={styles.capsuleDivider} />
            <View style={styles.capsuleCell}>
              <Text style={styles.capsuleKey}>R</Text>
              <Text style={styles.capsuleValue}>
                {rightStatus === 'connected' ? (isDemoMode ? 'sim' : 'live') : 'off'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.date}>{dateLabel}</Text>
        <Text style={styles.title}>Live gait</Text>

        <View style={styles.statusRow}>
          <View style={styles.statusLeft}>
            <View style={[styles.liveDot, !liveDot && styles.liveDotIdle]} />
            <Text style={styles.statusText}>{streamText}</Text>
          </View>
          <View style={[styles.classPill, { borderColor: `${gaitClass.color}55` }]}>
            <View style={[styles.classDot, { backgroundColor: gaitClass.color }]} />
            <Text style={styles.classText} numberOfLines={1}>{gaitClass.label}</Text>
          </View>
        </View>

        <View style={[styles.card, { height: cardH }]}>
          <LinearGradient
            colors={['rgba(255,172,108,0.11)', 'rgba(7,17,27,0)', 'rgba(96,212,255,0.08)']}
            start={{ x: 0, y: 0.15 }}
            end={{ x: 1, y: 0.85 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.cardSheen} pointerEvents="none" />

          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Plantar load</Text>
            <View style={styles.cardMeta}>
              <Text style={styles.cardSpec}>{isUsbPreview ? '4 FSR · USB test' : `${bothLive ? '8 FSR' : '4 FSR'} · 50 Hz target`}</Text>
              <View style={styles.copKey}>
                <View style={styles.copRing} />
                <Text style={styles.copText}>COP</Text>
              </View>
            </View>
          </View>

          <View style={[styles.feet, { height: insoleH }]}>
            <GlassInsole side="L" values={leftFsr} width={insoleW} height={insoleH} />
            <GlassInsole side="R" values={rightFsr} width={insoleW} height={insoleH} />
          </View>

          {bothLive ? <View style={styles.balance}>
            <View style={styles.balanceLabels}>
              <Text style={styles.balanceLabel}>
                Left <Text style={styles.balanceValue}>{shareLeft}%</Text>
              </Text>
              <Text style={styles.balanceLabel}>
                Right <Text style={styles.balanceValue}>{100 - shareLeft}%</Text>
              </Text>
            </View>
            <View
              style={styles.balanceTrack}
              onLayout={event => setTrackW(event.nativeEvent.layout.width)}
            >
              <LinearGradient
                colors={['#4b6885', '#5f7f9e']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
              <Animated.View style={[styles.balanceFill, { width: fillW }]}>
                <LinearGradient
                  colors={['#6db8e8', '#93d6f4']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
              <Animated.View style={[styles.balanceNotch, { left: notchLeft }]} />
            </View>
          </View> : <View style={styles.balance}><Text style={styles.balanceLabel}>Balance unavailable with one insole</Text></View>}
        </View>

        <View style={styles.metrics}>
          <Metric label="Steps" value={formatNumber(steps)} first />
          <Metric
            label="Symmetry"
            value={!bothLive || symmetry === null || symmetry === undefined ? '—' : Math.round(symmetry)}
            unit="%"
          />
          <Metric label="Active" value={formatTime(active)} />
        </View>

        <View style={styles.actions}>
          <QuickAction
            icon="waveform"
            label="Live"
            onPress={() => navigation.navigate('LiveView')}
          />
          <QuickAction
            icon="bell-alert-outline"
            label="Alerts"
            onPress={() => navigation.navigate('Alerts')}
          />
          <QuickAction icon="target" label="Zero-Tare" onPress={handleTare} />
          <QuickAction
            icon="file-chart-outline"
            label="Report"
            onPress={() => navigation.navigate('Profile')}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#050a10',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 28,
  },
  wordmark: {
    color: '#f2f8ff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.055)',
  },
  capsuleCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  capsuleKey: {
    color: 'rgba(213,230,248,0.58)',
    fontSize: 10.5,
    fontWeight: '500',
  },
  capsuleValue: {
    color: '#f2f8ff',
    fontSize: 10.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  capsuleDivider: {
    width: 1,
    height: 11,
    marginHorizontal: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  date: {
    marginTop: 16,
    color: 'rgba(211,228,247,0.55)',
    fontSize: 12,
    fontWeight: '500',
  },
  title: {
    marginTop: 0,
    color: '#f6faff',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '600',
    letterSpacing: -0.7,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 5,
    minHeight: 20,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#6ff3c6',
    ...(Platform.OS === 'web' ? { boxShadow: '0 0 8px rgba(111,243,198,0.6)' } : {}),
  },
  liveDotIdle: {
    backgroundColor: '#8fa3b7',
  },
  statusText: {
    color: 'rgba(215,232,249,0.62)',
    fontSize: 12.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  classPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 20,
    paddingHorizontal: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.045)',
    borderWidth: 1,
  },
  classDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  classText: {
    color: 'rgba(224,239,255,0.7)',
    fontSize: 9.5,
    fontWeight: '600',
    maxWidth: 92,
  },
  card: {
    marginTop: 14,
    borderRadius: 26,
    paddingVertical: 12,
    paddingHorizontal: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.11)',
    backgroundColor: 'rgba(255,255,255,0.045)',
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 26px 48px -30px rgba(0,0,0,0.9)' }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 24 },
          shadowOpacity: 0.45,
          shadowRadius: 32,
          elevation: 10,
        }),
  },
  cardSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  cardHead: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: '#f3f9ff',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardSpec: {
    color: 'rgba(211,228,247,0.5)',
    fontSize: 11,
    fontWeight: '500',
  },
  copKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  copRing: {
    width: 7,
    height: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#6ff3c6',
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  copText: {
    color: 'rgba(211,228,247,0.5)',
    fontSize: 11,
    fontWeight: '500',
  },
  feet: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  balance: {
    marginTop: 8,
    height: 22,
  },
  balanceLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 15,
  },
  balanceLabel: {
    color: 'rgba(211,228,247,0.5)',
    fontSize: 11.5,
    fontWeight: '500',
  },
  balanceValue: {
    color: 'rgba(240,249,255,0.9)',
    fontWeight: '700',
  },
  balanceTrack: {
    height: 4,
    marginTop: 3,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  balanceFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  balanceNotch: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(4,10,16,0.5)',
  },
  metrics: {
    marginTop: 12,
    height: 84,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.055)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  metric: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  metricDivider: {
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.07)',
  },
  metricLabel: {
    color: 'rgba(211,228,247,0.5)',
    fontSize: 10.5,
    fontWeight: '500',
  },
  metricLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  metricValue: {
    color: '#f3f9ff',
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.7,
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    marginLeft: 3,
    color: 'rgba(211,228,247,0.46)',
    fontSize: 10.5,
    fontWeight: '500',
  },
  actions: {
    marginTop: 12,
    height: 62,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 52,
    borderRadius: 14,
  },
  actionPressed: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  actionLabel: {
    color: '#b9cee2',
    fontSize: 9.5,
    fontWeight: '500',
  },
});
