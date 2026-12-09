import { Platform, type ViewStyle } from 'react-native';
import { lightColors, type ColorTokens } from './colors';

export type ShadowTokens = {
  shadowCard: ViewStyle;
  shadowRaised: ViewStyle;
  shadowFab: ViewStyle;
};

export function createShadows(c: ColorTokens): ShadowTokens {
  return {
    shadowCard: Platform.select({
      ios: {
        shadowColor: c.ink,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 2,
      },
      default: {},
    }) as ViewStyle,
    shadowRaised: Platform.select({
      ios: {
        shadowColor: c.ink,
        shadowOpacity: 0.1,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: {
        elevation: 4,
      },
      default: {},
    }) as ViewStyle,
    shadowFab: Platform.select({
      ios: {
        shadowColor: c.primary,
        shadowOpacity: 0.28,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 6,
      },
      default: {},
    }) as ViewStyle,
  };
}

const lightShadows = createShadows(lightColors);

/** Static light fallback — prefer useTheme().shadows */
export const shadowCard = lightShadows.shadowCard;
export const shadowRaised = lightShadows.shadowRaised;
export const shadowFab = lightShadows.shadowFab;
