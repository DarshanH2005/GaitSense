import { Platform } from 'react-native';

/** Tokens shared by every revamped screen. */
export const G = {
  bg: '#050a10',
  bg0: '#0a1523',
  bg1: '#07111b',
  bg2: '#050a10',
  text: '#f3f9ff',
  textStrong: '#f6faff',
  muted: 'rgba(211,228,247,0.55)',
  faint: 'rgba(211,228,247,0.38)',
  line: 'rgba(255,255,255,0.10)',
  lineFaint: 'rgba(255,255,255,0.07)',
  surface: 'rgba(255,255,255,0.055)',
  surfaceLow: 'rgba(255,255,255,0.035)',
  surfaceStrong: 'rgba(255,255,255,0.10)',
  mint: '#6ff3c6',
  mintSoft: 'rgba(111,243,198,0.12)',
  cyan: '#64d2ff',
  green: '#53e16f',
  amber: '#ffb874',
  red: '#ff6b6b',
  redSoft: 'rgba(255,107,107,0.12)',
  amberSoft: 'rgba(255,184,116,0.12)',
  radius: 22,
  radiusLarge: 26,
  pad: 16,
};

export const glassShadow = Platform.OS === 'web'
  ? { boxShadow: '0 24px 48px -30px rgba(0,0,0,0.9)' }
  : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.45,
      shadowRadius: 28,
      elevation: 8,
    };

export const font = Platform.select({
  web: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
  ios: 'System',
  android: 'sans-serif',
  default: 'sans-serif',
});

export const mono = Platform.select({
  web: '"SFMono-Regular", Consolas, monospace',
  ios: 'Courier',
  android: 'monospace',
  default: 'monospace',
});
