import { BORDER_RADIUS, COLORS, FONT_SIZES, SHADOWS, SPACING } from '../../../constants/theme';

export const INTERN_COLORS = {
  navy: {
    950: '#3D0C0F',
    900: '#5A1014',
    800: COLORS.primaryDark,
    700: COLORS.primary,
    600: COLORS.primaryLight,
    500: '#B93A41',
    400: '#CB666A',
    300: '#E1A7A9',
    200: '#F0D0D2',
    100: '#F8E6E7',
    50: '#FFF5F5',
  },
  crimson: {
    900: '#5A1014',
    800: COLORS.primaryDark,
    700: COLORS.primary,
    600: COLORS.primaryLight,
    500: '#B93A41',
    400: '#CB666A',
    300: '#E1A7A9',
    200: '#F0D0D2',
    100: '#F8E6E7',
    50: '#FFF5F5',
  },
  neutral: {
    950: '#151515',
    900: COLORS.textPrimary,
    800: '#343A40',
    700: '#495057',
    600: COLORS.textSecondary,
    500: '#8A8F96',
    400: '#ADB5BD',
    300: '#D7DBDF',
    200: '#E9ECEF',
    100: '#F3F4F6',
    50: '#FAF6F2',
    white: '#FFFFFF',
  },
  success: { 600: COLORS.success, 500: '#4FBF6B', 100: '#DFF4E5', 50: '#F2FBF5' },
  warning: { 600: '#CC8A00', 500: COLORS.warning, 100: '#FFF3CD', 50: '#FFF9E8' },
  info: { 600: COLORS.info, 500: '#47B8CC', 100: '#D8F1F6', 50: '#F1FBFD' },
  purple:  { 600: '#7C3AED', 500: '#8B5CF6', 100: '#EDE9FE', 50: '#F5F3FF' },
};

export const INTERN_SEMANTIC = {
  primary: COLORS.primary,
  primaryLight: COLORS.primaryLight,
  accent: COLORS.primary,
  accentDark: COLORS.primaryDark,
  background: '#F5F0EB',
  surface:         '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  card:            '#FFFFFF',
  textPrimary: COLORS.textPrimary,
  textSecondary: COLORS.textSecondary,
  textTertiary: COLORS.textLight,
  textInverse:     '#FFFFFF',
  border: '#EFEBE8',
  borderStrong: '#E0D7D2',
  divider: '#F3EEEA',
  error: COLORS.error,
  errorBg:         INTERN_COLORS.crimson[50],
  success: COLORS.success,
  successBg:       INTERN_COLORS.success[50],
  warning: INTERN_COLORS.warning[600],
  warningBg:       INTERN_COLORS.warning[50],
  info: COLORS.info,
  infoBg:          INTERN_COLORS.info[50],
  gradientPrimary: [COLORS.primaryDark, COLORS.primary] as [string, string],
  gradientAccent: [COLORS.primary, COLORS.primaryLight] as [string, string],
  gradientHero: ['#FFF8F6', '#F8EAEA'] as [string, string],
  gradientCard: ['#FFFFFF', '#FBF4F1'] as [string, string],
  gradientSuccess: [INTERN_COLORS.success[600], INTERN_COLORS.success[500]] as [string, string],
};

export const INTERN_SPACING = {
  xs: SPACING.xs,
  sm: SPACING.sm,
  md: 12,
  base: SPACING.md,
  lg: 20,
  xl: SPACING.lg,
  '2xl': SPACING.xl,
  '3xl': SPACING.xxl,
  '4xl': 48,
  '5xl': 64,
};

export const INTERN_RADIUS = {
  xs: BORDER_RADIUS.sm,
  sm: BORDER_RADIUS.md,
  md: BORDER_RADIUS.lg,
  lg: BORDER_RADIUS.xl,
  xl: 20,
  '2xl': 24,
  full: BORDER_RADIUS.full,
};

export const INTERN_FONT_SIZE = {
  xs: 11,
  sm: FONT_SIZES.xs,
  base: FONT_SIZES.sm,
  md: FONT_SIZES.md,
  lg: FONT_SIZES.lg,
  xl: FONT_SIZES.xl,
  '2xl': 26, '3xl': 30, '4xl': 36,
};

export const INTERN_FONT_WEIGHT = {
  regular:   '400' as const,
  medium:    '500' as const,
  semibold:  '600' as const,
  bold:      '700' as const,
  extrabold: '800' as const,
};

export const INTERN_SHADOW = {
  sm: SHADOWS.small,
  md: SHADOWS.medium,
  lg: SHADOWS.large,
  xl: {
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
};

export const INTERN_ANIMATION = {
  fast: 150, normal: 280, slow: 450,
  spring: { damping: 18, stiffness: 260 },
};

export const INTERN_UI = {
  COLORS: {
    PRIMARY:         INTERN_SEMANTIC.primary,
    PRIMARY_DARK:    INTERN_COLORS.navy[900],
    PRIMARY_LIGHT:   INTERN_COLORS.navy[600],
    SECONDARY:       INTERN_SEMANTIC.accent,
    SECONDARY_DARK:  INTERN_SEMANTIC.accentDark,
    SECONDARY_LIGHT: INTERN_COLORS.crimson[400],
    SUCCESS:         INTERN_SEMANTIC.success,
    SUCCESS_LIGHT:   INTERN_COLORS.success[500],
    WARNING:         INTERN_SEMANTIC.warning,
    WARNING_DARK:    INTERN_COLORS.warning[600],
    ERROR:           INTERN_SEMANTIC.error,
    ERROR_LIGHT:     INTERN_COLORS.crimson[400],
    INFO:            INTERN_SEMANTIC.info,
    NEUTRAL: {
      BLACK:    '#000000',
      WHITE:    '#FFFFFF',
      GRAY_900: INTERN_COLORS.neutral[900],
      GRAY_800: INTERN_COLORS.neutral[800],
      GRAY_700: INTERN_COLORS.neutral[700],
      GRAY_600: INTERN_COLORS.neutral[600],
      GRAY_500: INTERN_COLORS.neutral[500],
      GRAY_400: INTERN_COLORS.neutral[400],
      GRAY_300: INTERN_COLORS.neutral[300],
      GRAY_200: INTERN_COLORS.neutral[200],
      GRAY_100: INTERN_COLORS.neutral[100],
      GRAY_50:  INTERN_COLORS.neutral[50],
    },
    BACKGROUND:     INTERN_SEMANTIC.background,
    SURFACE:        INTERN_SEMANTIC.surface,
    BORDER:         INTERN_SEMANTIC.border,
    TEXT_PRIMARY:   INTERN_SEMANTIC.textPrimary,
    TEXT_SECONDARY: INTERN_SEMANTIC.textSecondary,
    TEXT_TERTIARY:  INTERN_SEMANTIC.textTertiary,
    DISABLED:       INTERN_COLORS.neutral[300],
  },
  SPACING: {
    MICRO: 2, XS: INTERN_SPACING.xs, SMALL: INTERN_SPACING.sm,
    SMALL_MEDIUM: INTERN_SPACING.md, MEDIUM: INTERN_SPACING.base,
    MEDIUM_LARGE: INTERN_SPACING.lg, LARGE: INTERN_SPACING.xl,
    LARGE_EXTRA: 28, EXTRA_LARGE: INTERN_SPACING['2xl'],
  },
  BORDER_RADIUS: {
    SMALL: INTERN_RADIUS.xs, MEDIUM: INTERN_RADIUS.sm, LARGE: INTERN_RADIUS.md,
    EXTRA_LARGE: INTERN_RADIUS.lg, ROUND: INTERN_RADIUS.xl, FULL: INTERN_RADIUS.full,
  },
  FONT: {
    FAMILY: { REGULAR: 'System', SEMIBOLD: 'System' },
    SIZE: {
      TINY: INTERN_FONT_SIZE.xs, XS: INTERN_FONT_SIZE.xs, SMALL: INTERN_FONT_SIZE.sm,
      BASE: INTERN_FONT_SIZE.base, MEDIUM: INTERN_FONT_SIZE.md, LARGE: INTERN_FONT_SIZE.lg,
      EXTRA_LARGE: INTERN_FONT_SIZE.xl, HUGE: INTERN_FONT_SIZE['3xl'],
    },
    WEIGHT: INTERN_FONT_WEIGHT,
    LINE_HEIGHT: { TIGHT: 1.2, SNUG: 1.375, NORMAL: 1.5, RELAXED: 1.625, LOOSE: 2 },
  },
  SHADOW: INTERN_SHADOW,
  ANIMATION_TIMING: { FAST: INTERN_ANIMATION.fast, NORMAL: INTERN_ANIMATION.normal, SLOW: INTERN_ANIMATION.slow, VERY_SLOW: 800 },
  BUTTON: { HEIGHT_SMALL: 36, HEIGHT_MEDIUM: 44, HEIGHT_LARGE: 52 },
  INPUT_HEIGHT: 52,
  INPUT_BORDER_RADIUS: INTERN_RADIUS.md,
  MIN_TOUCH_TARGET: 44,
};

export default INTERN_UI;
