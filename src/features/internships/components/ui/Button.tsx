import React, { useEffect, useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  Animated,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import * as Haptics from '../../utils/haptics';
import {
  INTERN_SEMANTIC,
  INTERN_COLORS,
  INTERN_RADIUS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_SPACING,
} from '../../constants/ui.constants';

type Variant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'accent'
  | 'success';

type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  haptic?: boolean;
}

function LoadingDots({ color }: { color: string }) {
  const loaderAnim = useRef([
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
  ]).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.stagger(
        120,
        loaderAnim.map(anim =>
          Animated.sequence([
            Animated.timing(anim, {
              toValue: 1,
              duration: 280,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0.35,
              duration: 280,
              useNativeDriver: true,
            }),
          ]),
        ),
      ),
    );

    loop.start();

    return () => {
      loop.stop();
      loaderAnim.forEach(anim => anim.setValue(0.35));
    };
  }, [loaderAnim]);

  return (
    <View style={styles.loaderRow} pointerEvents="none">
      {loaderAnim.map((anim, index) => (
        <Animated.View
          key={index}
          style={[
            styles.loaderDot,
            {
              backgroundColor: color,
              opacity: anim,
              transform: [
                {
                  scale: anim.interpolate({
                    inputRange: [0.35, 1],
                    outputRange: [0.82, 1.12],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const HEIGHT: Record<Size, number> = {
  sm: 40,
  md: 48,
  lg: 56,
};

const FS: Record<Size, number> = {
  sm: INTERN_FONT_SIZE.sm,
  md: INTERN_FONT_SIZE.base,
  lg: INTERN_FONT_SIZE.md,
};

const PX: Record<Size, number> = {
  sm: INTERN_SPACING.md,
  md: INTERN_SPACING.base,
  lg: INTERN_SPACING.xl,
};

export function InternButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
  textStyle,
  haptic = true,
}: ButtonProps) {
  const { width } = useWindowDimensions();
  const scale = useRef(new Animated.Value(1)).current;
  const isCompact = width < 380;

  const onPressIn = () =>
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 50,
      bounciness: 3,
    }).start();

  const onPressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 3,
    }).start();

  const handlePress = () => {
    if (haptic) {
      Haptics.impactAsync().catch(() => {});
    }
    onPress();
  };

  const isDisabled = disabled || isLoading;
  const h = Math.max(HEIGHT[size] - (isCompact ? 4 : 0), 40);
  const fs = FS[size] - (isCompact && size !== 'sm' ? 1 : 0);
  const px = Math.max(PX[size] - (isCompact ? 4 : 0), INTERN_SPACING.md);
  const borderRadius = INTERN_RADIUS.xl;
  const showDisabledStyle = isDisabled && variant !== 'success';
  const disabledBackgroundColor = INTERN_COLORS.neutral[300];
  const disabledTextColor = INTERN_COLORS.neutral[600];
  const disabledBorderColor = INTERN_COLORS.neutral[300];

  const baseStyle: StyleProp<ViewStyle> = [
    {
      height: h,
      minHeight: h,
      paddingHorizontal: px,
      borderRadius,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      alignSelf: fullWidth ? 'stretch' : 'flex-start',
    },
    showDisabledStyle && { opacity: 1 },
    fullWidth && { width: '100%' },
    style,
  ];

  const row = (color: string) => (
    <View style={[styles.row, isCompact && styles.rowCompact]}>
      {isLoading ? (
        <LoadingDots color={color} />
      ) : (
        <>
          {leftIcon && <View style={[styles.iconL, isCompact && styles.iconCompact]}>{leftIcon}</View>}

          <Text
            style={[
              styles.text,
              isCompact && styles.textCompact,
              {
                fontSize: fs,
                color,
              },
              textStyle,
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {title}
          </Text>

          {rightIcon && <View style={[styles.iconR, isCompact && styles.iconCompact]}>{rightIcon}</View>}
        </>
      )}
    </View>
  );

  const wrap = (child: React.ReactNode) => (
    <Animated.View
      style={[
        {
          transform: [{ scale }],
        },
        fullWidth && { width: '100%' },
      ]}
    >
      <TouchableOpacity
        onPress={handlePress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={isDisabled}
        activeOpacity={1}
        style={baseStyle}
      >
        {child}
      </TouchableOpacity>
    </Animated.View>
  );

  if (variant === 'primary' && !showDisabledStyle) {
    return wrap(
      <>
        <LinearGradient
          colors={[...INTERN_SEMANTIC.gradientPrimary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, { borderRadius }]}
        />
        {row('#ffffff')}
      </>
    );
  }

  if (variant === 'accent' && !showDisabledStyle) {
    return wrap(
      <>
        <LinearGradient
          colors={[...INTERN_SEMANTIC.gradientAccent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, { borderRadius }]}
        />
        {row('#ffffff')}
      </>
    );
  }

  const BG: Record<Variant, string> = {
    primary: INTERN_SEMANTIC.primary,
    accent: INTERN_SEMANTIC.accent,
    success: INTERN_COLORS.success[600],
    danger: INTERN_SEMANTIC.error,
    secondary: INTERN_COLORS.navy[50],
    outline: 'transparent',
    ghost: 'transparent',
  };

  const TC: Record<Variant, string> = {
    primary: '#fff',
    accent: '#fff',
    success: '#fff',
    danger: '#fff',
    secondary: INTERN_SEMANTIC.primary,
    outline: INTERN_SEMANTIC.primary,
    ghost: INTERN_SEMANTIC.primary,
  };

  const border =
    showDisabledStyle
      ? {
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor: disabledBorderColor,
        }
      : variant === 'outline'
      ? {
          borderWidth: 1.5,
          borderColor: INTERN_SEMANTIC.primary,
        }
      : {};

  return wrap(
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: showDisabledStyle ? disabledBackgroundColor : BG[variant],
          borderRadius,
        },
        border,
      ]}
    >
      {row(showDisabledStyle ? disabledTextColor : TC[variant])}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  rowCompact: {
    paddingHorizontal: 6,
  },
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loaderDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },

  text: {
    flex: 1,
    textAlign: 'center',
    flexShrink: 1,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    letterSpacing: 0.2,
  },
  textCompact: {
    letterSpacing: 0.1,
  },

  iconL: {
    marginRight: INTERN_SPACING.sm,
  },

  iconR: {
    marginLeft: INTERN_SPACING.sm,
  },
  iconCompact: {
    marginHorizontal: INTERN_SPACING.xs,
  },
});

export default InternButton;
