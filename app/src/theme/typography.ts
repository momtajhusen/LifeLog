import { StyleSheet, type TextStyle } from 'react-native';
import { lightColors, type ColorTokens } from './colors';

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export type TypographyTokens = {
  display: TextStyle;
  h1: TextStyle;
  h2: TextStyle;
  h3: TextStyle;
  body: TextStyle;
  bodyMuted: TextStyle;
  caption: TextStyle;
  label: TextStyle;
  micro: TextStyle;
  value: TextStyle;
  helper: TextStyle;
};

export function createTypography(c: ColorTokens): TypographyTokens {
  return StyleSheet.create({
    display: {
      fontFamily: fonts.extrabold,
      fontSize: 34,
      lineHeight: 40,
      letterSpacing: -1,
      color: c.ink,
    },
    h1: {
      fontFamily: fonts.bold,
      fontSize: 26,
      lineHeight: 32,
      letterSpacing: -0.5,
      color: c.ink,
    },
    h2: {
      fontFamily: fonts.bold,
      fontSize: 19,
      lineHeight: 26,
      letterSpacing: -0.3,
      color: c.ink,
    },
    h3: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      lineHeight: 21,
      letterSpacing: -0.1,
      color: c.ink,
    },
    body: {
      fontFamily: fonts.regular,
      fontSize: 15,
      lineHeight: 22,
      color: c.ink,
    },
    bodyMuted: {
      fontFamily: fonts.regular,
      fontSize: 15,
      lineHeight: 22,
      color: c.muted,
    },
    caption: {
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: c.muted,
    },
    label: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      lineHeight: 20,
      color: c.ink,
    },
    micro: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      lineHeight: 16,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: c.muted,
    },
    value: {
      fontFamily: fonts.bold,
      fontSize: 24,
      lineHeight: 30,
      letterSpacing: -0.4,
      color: c.ink,
    },
    helper: {
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 16,
      color: c.subtle,
    },
  });
}

/** Static light fallback — prefer useTheme().typography */
export const typography = createTypography(lightColors);
