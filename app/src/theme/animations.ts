import { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';

export const ANIM_DURATION = {
  fast: 150,
  normal: 240,
  slow: 340,
} as const;

export const STAGGER_MS = 45;
export const MAX_STAGGER_INDEX = 8;

export const EASE_OUT = Easing.out(Easing.cubic);

export const SPRING_SNAPPY = {
  damping: 18,
  stiffness: 280,
  mass: 0.8,
} as const;

export const SPRING_GENTLE = {
  damping: 20,
  stiffness: 180,
  mass: 0.9,
} as const;

export function staggerDelay(index = 0): number {
  return Math.min(Math.max(index, 0), MAX_STAGGER_INDEX) * STAGGER_MS;
}

/** Staggered fade-up entering animation for list rows and sections. */
export function enterFadeUp(index = 0, duration: number = ANIM_DURATION.normal) {
  return FadeInDown.duration(duration)
    .delay(staggerDelay(index))
    .easing(EASE_OUT);
}

/** Clean fade entering animation for screens & overlays. */
export function enterFade(delay = 0, duration: number = ANIM_DURATION.normal) {
  return FadeIn.duration(duration).delay(delay).easing(EASE_OUT);
}
