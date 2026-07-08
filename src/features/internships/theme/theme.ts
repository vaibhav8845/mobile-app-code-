import {
  INTERN_COLORS,
  INTERN_SEMANTIC,
  INTERN_SPACING,
  INTERN_RADIUS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_SHADOW,
  INTERN_ANIMATION,
} from '../constants/ui.constants';

export const internTheme = {
  colors: { ...INTERN_COLORS, ...INTERN_SEMANTIC },
  spacing: INTERN_SPACING,
  radius: INTERN_RADIUS,
  fontSize: INTERN_FONT_SIZE,
  fontWeight: INTERN_FONT_WEIGHT,
  shadow: INTERN_SHADOW,
  animation: INTERN_ANIMATION,

  card: {
    background: INTERN_SEMANTIC.surface,
    border: INTERN_SEMANTIC.border,
    radius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    ...INTERN_SHADOW.md,
  },
  input: {
    height: 52,
    radius: INTERN_RADIUS.md,
    background: INTERN_SEMANTIC.surface,
    border: INTERN_SEMANTIC.border,
    borderFocused: INTERN_SEMANTIC.primary,
    borderError: INTERN_SEMANTIC.error,
  },
  button: {
    heights: { sm: 36, md: 44, lg: 52 },
    radius: INTERN_RADIUS.xl,
  },
  header: {
    background: INTERN_SEMANTIC.primary,
    text: '#FFFFFF',
    height: 56,
  },
  tabBar: {
    background: INTERN_SEMANTIC.surface,
    active: INTERN_SEMANTIC.primary,
    inactive: INTERN_SEMANTIC.textTertiary,
    height: 64,
  },
} as const;

export type InternAppTheme = typeof internTheme;

export const internDarkTheme: InternAppTheme = {
  ...internTheme,
  colors: {
    ...internTheme.colors,
    background:      INTERN_COLORS.navy[950],
    surface:         INTERN_COLORS.navy[900],
    surfaceElevated: INTERN_COLORS.navy[800],
    card:            INTERN_COLORS.navy[900],
    textPrimary:     '#FFFFFF',
    textSecondary:   INTERN_COLORS.neutral[400],
    textTertiary:    INTERN_COLORS.neutral[500],
    border:          INTERN_COLORS.navy[700],
    borderStrong:    INTERN_COLORS.navy[600],
    divider:         INTERN_COLORS.navy[800],
  },
  card: {
    background: INTERN_COLORS.navy[900],
    border: INTERN_COLORS.navy[700],
    radius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    ...INTERN_SHADOW.md,
  },
  input: {
    height: 52,
    radius: INTERN_RADIUS.md,
    background: INTERN_COLORS.navy[800],
    border: INTERN_COLORS.navy[700],
    borderFocused: INTERN_COLORS.navy[400],
    borderError: INTERN_SEMANTIC.error,
  },
  tabBar: {
    background: INTERN_COLORS.navy[900],
    active: INTERN_COLORS.navy[300],
    inactive: INTERN_COLORS.neutral[600],
    height: 64,
  },
};

export default internTheme;
