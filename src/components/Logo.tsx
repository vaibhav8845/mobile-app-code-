import React from 'react';
import {Image, StyleSheet, ImageStyle} from 'react-native';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  style?: ImageStyle;
}

const Logo: React.FC<LogoProps> = ({size = 'medium', style}) => {
  const logoStyle = styles[size];

  return (
    <Image
      source={require('../assets/logo_inter.png')}
      style={[logoStyle, style]}
      resizeMode="contain"
    />
  );
};

const styles = StyleSheet.create({
  small: {
    width: 120,
    height: 40,
  },
  medium: {
    width: 180,
    height: 60,
  },
  large: {
    width: 240,
    height: 80,
  },
});

export default Logo;
