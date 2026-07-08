export const COLORS = {
  // Primary colors from interviewaxis.com
  primary: '#88171B', // Maroon/Red primary color - used for buttons, borders, theme
  primaryDark: '#6B1216',
  primaryLight: '#A52028',
  
  // Profile and highlight color
  profile: '#88171B', // Profile button and highlights after login
  
  // Splash screen gradient colors
  splashGradientStart: '#4196E3', // Linear gradient start
  splashGradientEnd: '#373598', // Linear gradient end
  
  // Secondary colors
  secondary: '#212529', // Dark text color
  secondaryLight: '#6C757D',
  
  // Background colors
  background: '#FFFFFF',
  backgroundGray: '#F8F9FA',
  
  // Text colors
  textPrimary: '#212529',
  textSecondary: '#6C757D',
  textLight: '#ADB5BD',
  textWhite: '#FFFFFF',
  
  // Input colors
  inputBackground: '#FFFFFF',
  inputBorder: '#E0E0E0',
  inputBorderFocus: '#88171B',
  inputPlaceholder: '#999999',
  
  // Status colors
  success: '#28A745',
  error: '#DC3545',
  warning: '#FFC107',
  info: '#17A2B8',
  
  // UI colors
  border: '#E0E0E0',
  divider: '#E9ECEF',
  shadow: '#000000',
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  semiBold: 'System',
};

export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const SHADOWS = {
  small: {
    shadowColor: COLORS.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  medium: {
    shadowColor: COLORS.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  large: {
    shadowColor: COLORS.shadow,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
};
