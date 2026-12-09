/**
 * Material 3–inspired light & dark schemes.
 * Same token names in both palettes so UI can swap via ThemeContext.
 */

export type ColorTokens = {
  // Surfaces
  bg: string;
  surface: string;
  surfaceMuted: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;

  // Ink
  ink: string;
  onSurface: string;
  muted: string;
  subtle: string;
  outline: string;
  outlineVariant: string;
  border: string;
  borderStrong: string;

  // Primary (teal accents / buttons)
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  primarySoft: string;
  primaryInk: string;
  /** Soft sky fill for primary-tone cards (not neon primary) */
  primaryCard: string;
  primaryCardBorder: string;

  // Accent / secondary (warm)
  accent: string;
  onAccent: string;
  accentContainer: string;
  onAccentContainer: string;
  accentSoft: string;

  // Status
  danger: string;
  onDanger: string;
  dangerContainer: string;
  dangerSoft: string;
  success: string;
  successContainer: string;

  white: string;
  overlay: string;
  /** Field / input fill that stays readable on both schemes */
  inputFill: string;
  /** Accent card border */
  accentBorder: string;
};

export const lightColors: ColorTokens = {
  bg: '#EEF2F6',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  surfaceContainer: '#F8FAFC',
  surfaceContainerHigh: '#E8EEF4',
  surfaceContainerHighest: '#E2E8F0',

  ink: '#0F172A',
  onSurface: '#0F172A',
  muted: '#475569',
  subtle: '#64748B',
  outline: '#E2E8F0',
  outlineVariant: '#CBD5E1',
  border: '#D0D7E2',
  borderStrong: '#94A3B8',

  primary: '#0F766E',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D6EAF5',
  onPrimaryContainer: '#1E4A5C',
  primarySoft: '#D6EAF5',
  primaryInk: '#1E4A5C',
  primaryCard: '#6BA8C9',
  primaryCardBorder: '#5A98B8',

  accent: '#EA580C',
  onAccent: '#FFFFFF',
  accentContainer: '#FFEDD5',
  onAccentContainer: '#9A3412',
  accentSoft: '#FFEDD5',

  danger: '#DC2626',
  onDanger: '#FFFFFF',
  dangerContainer: '#FEE2E2',
  dangerSoft: '#FEE2E2',
  success: '#059669',
  successContainer: '#D1FAE5',

  white: '#FFFFFF',
  overlay: 'rgba(15, 23, 42, 0.45)',
  inputFill: '#FFFFFF',
  accentBorder: '#FDBA74',
};

export const darkColors: ColorTokens = {
  bg: '#0B1220',
  surface: '#152033',
  surfaceMuted: '#111A2B',
  surfaceContainer: '#111A2B',
  surfaceContainerHigh: '#1E2A3F',
  surfaceContainerHighest: '#243247',

  ink: '#F1F5F9',
  onSurface: '#F1F5F9',
  muted: '#94A3B8',
  subtle: '#64748B',
  outline: '#243247',
  outlineVariant: '#334155',
  border: '#2A3A52',
  borderStrong: '#475569',

  primary: '#5BA8C4',
  onPrimary: '#06202A',
  primaryContainer: '#1A4558',
  onPrimaryContainer: '#B8D9EB',
  primarySoft: '#1A4558',
  primaryInk: '#B8D9EB',
  primaryCard: '#1A4558',
  primaryCardBorder: '#2A5F73',

  accent: '#FB923C',
  onAccent: '#431407',
  accentContainer: '#7C2D12',
  onAccentContainer: '#FFEDD5',
  accentSoft: '#7C2D12',

  danger: '#F87171',
  onDanger: '#450A0A',
  dangerContainer: '#7F1D1D',
  dangerSoft: '#7F1D1D',
  success: '#34D399',
  successContainer: '#064E3B',

  white: '#FFFFFF',
  overlay: 'rgba(2, 6, 23, 0.65)',
  inputFill: '#0F172A',
  accentBorder: '#EA580C',
};

/** Static light fallback for rare non-hook imports */
export const colors = lightColors;
