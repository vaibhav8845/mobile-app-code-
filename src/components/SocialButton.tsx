import React from 'react';
import {TouchableOpacity, Text, StyleSheet, ViewStyle} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {COLORS, SPACING, BORDER_RADIUS, FONT_SIZES} from '../constants/theme';

interface SocialButtonProps {
  provider: 'google' | 'linkedin' | 'facebook' | 'apple';
  onPress: () => void;
  style?: ViewStyle;
}

const SocialButton: React.FC<SocialButtonProps> = ({
  provider,
  onPress,
  style,
}) => {
  const getProviderIcon = () => {
    switch (provider) {
      case 'google':
        return 'logo-google';
      case 'linkedin':
        return 'logo-linkedin';
      case 'facebook':
        return 'logo-facebook';
      case 'apple':
        return 'logo-apple';
      default:
        return 'help-circle-outline';
    }
  };

  const getProviderIconColor = () => {
    switch (provider) {
      case 'google':
        return '#DB4437';
      case 'linkedin':
        return '#0077B5';
      case 'facebook':
        return '#4267B2';
      case 'apple':
        return '#000000';
      default:
        return COLORS.textPrimary;
    }
  };

  const getProviderLabel = () => {
    switch (provider) {
      case 'google':
        return 'Google';
      case 'linkedin':
        return 'LinkedIn';
      case 'facebook':
        return 'Facebook';
      case 'apple':
        return 'Apple';
      default:
        return '';
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, style]}
      onPress={onPress}
      activeOpacity={0.7}>
      <Icon 
        name={getProviderIcon()} 
        size={20} 
        color={getProviderIconColor()} 
        style={styles.icon} 
      />
      <Text style={styles.label}>{getProviderLabel()}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    flex: 1,
  },
  icon: {
    marginRight: SPACING.sm,
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
});

export default SocialButton;
