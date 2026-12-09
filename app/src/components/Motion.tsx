import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  ANIM_DURATION,
  EASE_OUT,
  SPRING_SNAPPY,
  enterFadeUp,
} from '@/theme/animations';

type GlyphName = ComponentProps<typeof MaterialIcons>['name'];

/** Staggered fade-up wrapper for dashboard sections & cards. */
export function AnimatedSection({
  index = 0,
  style,
  children,
}: {
  index?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Animated.View entering={enterFadeUp(index)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Staggered fade-up wrapper for list items (capped delay for long lists). */
export function AnimatedListItem({
  index,
  style,
  children,
}: {
  index: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Animated.View entering={enterFadeUp(index, ANIM_DURATION.normal)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Smooth 60fps Reanimated scale press feedback wrapper. */
export function AnimatedPressable({
  scaleTo = 0.97,
  style,
  containerStyle,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...rest
}: PressableProps & {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      style={containerStyle}
      onPressIn={(e) => {
        if (!disabled) {
          scale.value = withSpring(scaleTo, SPRING_SNAPPY);
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, SPRING_SNAPPY);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, animStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Tab bar icon with subtle spring pop when focused. */
export function AnimatedTabIcon({
  name,
  color,
  size,
  focused,
}: {
  name: GlyphName;
  color: string;
  size: number;
  focused: boolean;
}) {
  const scale = useSharedValue(focused ? 1.1 : 1);
  const translateY = useSharedValue(focused ? -1.5 : 0);

  useEffect(() => {
    scale.value = withSpring(focused ? 1.12 : 1, SPRING_SNAPPY);
    translateY.value = withTiming(focused ? -1.5 : 0, {
      duration: ANIM_DURATION.fast,
      easing: EASE_OUT,
    });
  }, [focused, scale, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <MaterialIcons name={name} color={color} size={size} />
    </Animated.View>
  );
}
