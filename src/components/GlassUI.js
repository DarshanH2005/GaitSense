import React, { useCallback, useId } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { setStatusBarStyle } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { G, glassShadow, font, mono } from '../theme/glass';

/** Light status bar while a dark glass screen is focused. */
export function useGlassStatusBar() {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );
}

/** The shared screen ground: deep ink plus three soft aurora pools. */
export function GlassBackdrop() {
  const raw = useId().replace(/:/g, '');
  const id = `glass-bg-${raw}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[G.bg0, G.bg1, G.bg2]}
        locations={[0, 0.46, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <Defs>
          <RadialGradient id={`${id}-blue`} cx="12%" cy="2%" r="62%">
            <Stop offset="0" stopColor="#3a7be4" stopOpacity="0.32" />
            <Stop offset="0.62" stopColor="#3a7be4" stopOpacity="0.07" />
            <Stop offset="1" stopColor="#3a7be4" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`${id}-teal`} cx="96%" cy="42%" r="55%">
            <Stop offset="0" stopColor="#60e6c6" stopOpacity="0.1" />
            <Stop offset="1" stopColor="#60e6c6" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`${id}-warm`} cx="54%" cy="100%" r="52%">
            <Stop offset="0" stopColor="#ffaa62" stopOpacity="0.11" />
            <Stop offset="1" stopColor="#ffaa62" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100" height="100" fill={`url(#${id}-blue)`} />
        <Rect width="100" height="100" fill={`url(#${id}-teal)`} />
        <Rect width="100" height="100" fill={`url(#${id}-warm)`} />
      </Svg>
    </View>
  );
}

/** Screen shell: dark ground, status bar, safe-area padding and scrolling. */
export function GlassScreen({ children, scroll = true, contentContainerStyle, style }) {
  useGlassStatusBar();
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + 14,
    paddingHorizontal: 20,
    paddingBottom: 24,
  };
  return (
    <View style={[styles.screen, style]}>
      <GlassBackdrop />
      {scroll ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[padding, contentContainerStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.static, padding, contentContainerStyle]}>{children}</View>
      )}
    </View>
  );
}

export function GlassHeader({ eyebrow, title, subtitle, left, right }) {
  return (
    <View style={styles.header}>
      {left ? <View style={styles.headerLeft}>{left}</View> : null}
      <View style={styles.headerText}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

export function GlassIconButton({ icon, onPress, active, label, tone = G.text }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.iconButton,
        active && styles.iconButtonActive,
        pressed && styles.pressed,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={18} color={active ? G.mint : tone} />
    </Pressable>
  );
}

export function GlassCard({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const PILL_TONES = {
  neutral: { bg: 'rgba(255,255,255,0.06)', border: G.line, color: G.muted },
  mint: { bg: G.mintSoft, border: 'rgba(111,243,198,0.28)', color: G.mint },
  green: { bg: 'rgba(83,225,111,0.12)', border: 'rgba(83,225,111,0.26)', color: G.green },
  amber: { bg: G.amberSoft, border: 'rgba(255,184,116,0.28)', color: G.amber },
  red: { bg: G.redSoft, border: 'rgba(255,107,107,0.28)', color: G.red },
};

export function GlassPill({ children, tone = 'neutral', icon, style }) {
  const t = PILL_TONES[tone] || PILL_TONES.neutral;
  return (
    <View style={[styles.pill, { backgroundColor: t.bg, borderColor: t.border }, style]}>
      {icon ? <MaterialCommunityIcons name={icon} size={12} color={t.color} /> : null}
      <Text style={[styles.pillText, { color: t.color }]} numberOfLines={1}>{children}</Text>
    </View>
  );
}

export function GlassSegmented({ options, value, onChange }) {
  return (
    <View style={styles.segmented}>
      {options.map(option => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="button"
            accessibilityState={active ? { selected: true } : {}}
            style={({ pressed }) => [
              styles.segment,
              active && styles.segmentActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function GlassButton({ label, onPress, icon, variant = 'secondary', style }) {
  const primary = variant === 'primary';
  const danger = variant === 'danger';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.button,
        primary && styles.buttonPrimary,
        danger && styles.buttonDanger,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={17}
          color={primary ? '#04180f' : danger ? G.red : G.text}
        />
      ) : null}
      <Text
        style={[
          styles.buttonText,
          primary && styles.buttonTextPrimary,
          danger && styles.buttonTextDanger,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function GlassEmpty({ icon = 'shield-check-outline', title, body, children }) {
  return (
    <GlassCard style={styles.empty}>
      <View style={styles.emptyIcon}>
        <MaterialCommunityIcons name={icon} size={26} color={G.mint} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {children}
    </GlassCard>
  );
}

export function GlassSectionTitle({ title, subtitle, right }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function GlassDivider({ style }) {
  return <View style={[styles.divider, style]} />;
}

export function GlassInput({ label, value, onChangeText, placeholder, keyboardType, style }) {
  return (
    <View style={[styles.inputGroup, style]}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={G.faint}
        keyboardType={keyboardType}
        autoCapitalize="none"
      />
    </View>
  );
}

export function GlassStat({ label, value, unit, style }) {
  return (
    <View style={[styles.stat, style]}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statLine}>
        <Text style={styles.statValue}>{value}</Text>
        {unit ? <Text style={styles.statUnit}>{unit}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: G.bg },
  scroll: { flex: 1 },
  static: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  headerLeft: { paddingTop: 2 },
  headerText: { flex: 1, minWidth: 0 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 },
  eyebrow: {
    color: 'rgba(211,228,247,0.45)',
    fontFamily: font,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  headerTitle: {
    color: G.textStrong,
    fontFamily: font,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    color: G.muted,
    fontFamily: font,
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 3,
  },
  card: {
    backgroundColor: G.surface,
    borderWidth: 1,
    borderColor: G.line,
    borderRadius: G.radius,
    padding: G.pad,
    ...glassShadow,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: G.line,
  },
  iconButtonActive: {
    backgroundColor: G.mintSoft,
    borderColor: 'rgba(111,243,198,0.3)',
  },
  pressed: { opacity: 0.7 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  pillText: {
    fontFamily: font,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  segmented: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: G.line,
    gap: 3,
  },
  segment: {
    flex: 1,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  segmentText: {
    color: G.muted,
    fontFamily: font,
    fontSize: 11.5,
    fontWeight: '600',
  },
  segmentTextActive: { color: G.text },
  button: {
    minHeight: 46,
    borderRadius: 16,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: G.line,
  },
  buttonPrimary: {
    backgroundColor: G.mint,
    borderColor: G.mint,
  },
  buttonDanger: {
    backgroundColor: G.redSoft,
    borderColor: 'rgba(255,107,107,0.28)',
  },
  buttonText: {
    color: G.text,
    fontFamily: font,
    fontSize: 12,
    fontWeight: '600',
  },
  buttonTextPrimary: { color: '#04180f' },
  buttonTextDanger: { color: G.red },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 26, paddingHorizontal: 20 },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: G.mintSoft,
    borderWidth: 1,
    borderColor: 'rgba(111,243,198,0.22)',
    marginBottom: 4,
  },
  emptyTitle: {
    color: G.text,
    fontFamily: font,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyBody: {
    color: G.muted,
    fontFamily: font,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 280,
  },
  section: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionText: { flex: 1, minWidth: 0 },
  sectionTitle: {
    color: G.text,
    fontFamily: font,
    fontSize: 14,
    fontWeight: '600',
  },
  sectionSub: {
    color: G.faint,
    fontFamily: font,
    fontSize: 10.5,
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: G.lineFaint },
  inputGroup: { gap: 5 },
  inputLabel: {
    color: G.muted,
    fontFamily: font,
    fontSize: 10.5,
    fontWeight: '500',
  },
  input: {
    height: 44,
    borderRadius: 13,
    paddingHorizontal: 12,
    color: G.text,
    fontFamily: font,
    fontSize: 13,
    backgroundColor: 'rgba(255,255,255,0.045)',
    borderWidth: 1,
    borderColor: G.line,
  },
  stat: { flex: 1, minWidth: 0, paddingHorizontal: 12, justifyContent: 'center' },
  statLabel: {
    color: G.muted,
    fontFamily: font,
    fontSize: 10.5,
    fontWeight: '500',
  },
  statLine: { flexDirection: 'row', alignItems: 'baseline', marginTop: 2 },
  statValue: {
    color: G.text,
    fontFamily: font,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.7,
    fontVariant: ['tabular-nums'],
  },
  statUnit: {
    marginLeft: 3,
    color: G.faint,
    fontFamily: font,
    fontSize: 10.5,
    fontWeight: '500',
  },
});
