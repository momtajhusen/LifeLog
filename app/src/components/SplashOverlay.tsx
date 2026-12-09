import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { fonts } from '@/theme';
import { EASE_OUT } from '@/theme/animations';

const BRAND_PRIMARY = '#604183';
const MIN_VISIBLE_MS = 750;

/**
 * Animated full-screen splash overlay matching app.json (#604183)
 * for a seamless, flash-free native-to-JS handoff on iOS, Android, and Expo Go.
 */
export function SplashOverlay({
  ready,
  onLayoutReady,
}: {
  ready: boolean;
  onLayoutReady?: () => void;
}) {
  const [done, setDone] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);

  const containerOpacity = useSharedValue(1);
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.9);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(8);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 360, easing: EASE_OUT });
    logoScale.value = withTiming(1, { duration: 420, easing: EASE_OUT });
    textOpacity.value = withDelay(
      140,
      withTiming(1, { duration: 320, easing: EASE_OUT }),
    );
    textTranslateY.value = withDelay(
      140,
      withTiming(0, { duration: 320, easing: EASE_OUT }),
    );

    const timer = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [logoOpacity, logoScale, textOpacity, textTranslateY]);

  useEffect(() => {
    if (!ready || !minElapsed || done) return;
    containerOpacity.value = withTiming(
      0,
      { duration: 320, easing: EASE_OUT },
      (finished) => {
        if (finished) runOnJS(setDone)(true);
      },
    );
  }, [ready, minElapsed, done, containerOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  if (done) return null;

  return (
    <Animated.View
      onLayout={onLayoutReady}
      pointerEvents={ready && minElapsed ? 'none' : 'auto'}
      style={[styles.overlay, containerStyle]}
    >
      <View style={styles.center}>
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <Image
            source={require('../../assets/images/splash-icon.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="LifeLog"
          />
        </Animated.View>

        <Animated.View style={[styles.textWrap, textStyle]}>
          <Text style={styles.title}>LifeLog</Text>
          <Text style={styles.subtitle}>Private family vault</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: BRAND_PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    width: 108,
    height: 108,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 108,
    height: 108,
  },
  textWrap: {
    alignItems: 'center',
    marginTop: 20,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 30,
    letterSpacing: -0.6,
    color: '#FFFFFF',
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    letterSpacing: 0.4,
    color: 'rgba(255,255,255,0.78)',
    marginTop: 4,
  },
});
