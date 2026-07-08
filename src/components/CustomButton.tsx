import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import {COLORS, SPACING, BORDER_RADIUS, FONT_SIZES} from '../constants/theme';

interface CustomButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  leftIcon?: any;
  rightIcon?: any;
}

const CustomButton: React.FC<CustomButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled = false,
  loading = false,
  style,
  textStyle,
  leftIcon,
  rightIcon,
}) => {
  const getButtonStyle = () => {
    const baseStyle = [styles.button, styles[`button_${size}`]];

    switch (variant) {
      case 'primary':
        return [...baseStyle, styles.primaryButton];
      case 'secondary':
        return [...baseStyle, styles.secondaryButton];
      case 'outline':
        return [...baseStyle, styles.outlineButton];
      case 'text':
        return [...baseStyle, styles.textButton];
      default:
        return [...baseStyle, styles.primaryButton];
    }
  };

  const getTextStyle = () => {
    const baseStyle = [styles.buttonText, styles[`buttonText_${size}`]];

    switch (variant) {
      case 'primary':
        return [...baseStyle, styles.primaryButtonText];
      case 'secondary':
        return [...baseStyle, styles.secondaryButtonText];
      case 'outline':
        return [...baseStyle, styles.outlineButtonText];
      case 'text':
        return [...baseStyle, styles.textButtonText];
      default:
        return [...baseStyle, styles.primaryButtonText];
    }
  };

  return (
    <TouchableOpacity
      style={[
        ...getButtonStyle(),
        disabled && styles.disabledButton,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}>
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? COLORS.textWhite : COLORS.primary}
        />
      ) : (
        <>
          {leftIcon && <Text style={styles.iconText}>{leftIcon}</Text>}
          <Text style={[...getTextStyle(), textStyle]}>{title}</Text>
          {rightIcon && <Text style={styles.iconText}>{rightIcon}</Text>}
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
  },
  button_small: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    // height: 36,
  },
  button_medium: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    // height: 44,
  },
  button_large: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    // height: 56,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
  },
  secondaryButton: {
    backgroundColor: COLORS.secondary,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  textButton: {
    backgroundColor: 'transparent',
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    fontWeight: '600',
  },
  buttonText_small: {
    fontSize: FONT_SIZES.sm,
  },
  buttonText_medium: {
    fontSize: FONT_SIZES.md,
  },
  buttonText_large: {
    fontSize: FONT_SIZES.lg,
  },
  primaryButtonText: {
    color: COLORS.textWhite,
  },
  secondaryButtonText: {
    color: COLORS.textWhite,
  },
  outlineButtonText: {
    color: COLORS.primary,
  },
  textButtonText: {
    color: COLORS.primary,
  },
  iconText: {
    fontSize: FONT_SIZES.lg,
    marginHorizontal: SPACING.sm,
  },
});

export default CustomButton;
