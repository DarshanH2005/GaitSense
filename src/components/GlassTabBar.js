import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGait } from '../context/GaitContext';

/**
 * The revamp's floating glass dock. It replaces the default bottom tab bar so
 * the new Dashboard and the existing tabs share the same navigation language.
 */

const TABS = {
  Dashboard: { label: 'Home', icon: 'home-variant', iconOff: 'home-variant-outline' },
  LiveView: { label: 'Live', icon: 'motion-sensor', iconOff: 'motion-sensor' },
  History: { label: 'History', icon: 'history', iconOff: 'history' },
  Alerts: { label: 'Alerts', icon: 'bell', iconOff: 'bell-outline' },
  Profile: { label: 'Profile', icon: 'account', iconOff: 'account-outline' },
};

export default function GlassTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const gait = useGait();
  const unread = gait?.unreadAlertCount || 0;

  return (
    <View style={[styles.bar, { height: 76 + insets.bottom, paddingBottom: insets.bottom + 8 }]}>
      <View style={styles.pill}>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.035)']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {state.routes.map((route, index) => {
          const item = TABS[route.name];
          if (!item) return null;
          const focused = state.index === index;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={item.label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={({ pressed }) => [
                styles.tab,
                focused && styles.tabActive,
                pressed && styles.tabPressed,
              ]}
            >
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons
                  name={focused ? item.icon : item.iconOff || item.icon}
                  size={20}
                  color={focused ? '#6ff3c6' : '#9db3c9'}
                />
                {route.name === 'Alerts' && unread > 0 ? <View style={styles.badge} /> : null}
              </View>
              <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#050a10',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  pill: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    marginHorizontal: 16,
    padding: 6,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.11)',
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 18px 36px -24px rgba(0,0,0,0.9)' }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: 0.55,
          shadowRadius: 24,
          elevation: 12,
        }),
  },
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 16,
  },
  tabActive: {
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  tabPressed: {
    opacity: 0.72,
  },
  iconWrap: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ff6b6b',
  },
  label: {
    color: '#9db3c9',
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  labelActive: {
    color: '#eef8ff',
  },
});
