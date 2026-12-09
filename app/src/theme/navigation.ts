import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { lightColors, type ColorTokens } from './colors';
import { fonts } from './typography';

/**
 * Toolbar row under the status bar — slightly under OS defaults
 * (iOS 44 → 40, Android 64 → 56) so the bar feels compact without clipping.
 */
export const COMPACT_TOOLBAR_HEIGHT = Platform.select({
  ios: 44,
  android: 56,
  default: 44,
}) as number;

export function createHeaderStyle(c: ColorTokens): ViewStyle {
  return {
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    elevation: 0,
    shadowOpacity: 0,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 0,
  };
}

/** Visual chrome only — never set a raw `height` here (it would swallow the status bar). */
export const headerStyle: ViewStyle = createHeaderStyle(lightColors);

/**
 * Prefer no fixed height: React Navigation applies the status-bar inset itself.
 * Setting `height: inset + toolbar` AND status-bar padding causes a top gap
 * and clips the scene under the header / above the tab bar.
 */
export function headerStyleWithInset(_topInset: number, c: ColorTokens = lightColors): ViewStyle {
  return createHeaderStyle(c);
}

export function createHeaderTitleStyle(c: ColorTokens): TextStyle {
  return {
    fontFamily: fonts.extrabold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.5,
    color: c.ink,
    includeFontPadding: false,
  };
}

export const headerTitleStyle: TextStyle = createHeaderTitleStyle(lightColors);

export const headerTitleContainerStyle: ViewStyle = {
  paddingVertical: 2,
};

export function createScreenHeaderOptions(c: ColorTokens) {
  return {
    headerStyle: createHeaderStyle(c),
    headerTitleStyle: createHeaderTitleStyle(c),
    headerTitleContainerStyle,
    headerShadowVisible: false,
    headerTintColor: c.primary,
    headerTitleAlign: 'left' as const,
    headerBackTitleVisible: false,
    contentStyle: { backgroundColor: c.bg } as ViewStyle,
  };
}

export const screenHeaderOptions = createScreenHeaderOptions(lightColors);

export function screenHeaderOptionsWithInset(topInset: number, c: ColorTokens = lightColors) {
  return {
    ...createScreenHeaderOptions(c),
    headerStyle: headerStyleWithInset(topInset, c),
  };
}
