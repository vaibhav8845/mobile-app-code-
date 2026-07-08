import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

interface AnimatedScreenProps {
  children: React.ReactNode;
  isActive: boolean;
  direction?: 'left' | 'right';
}

const AnimatedScreen: React.FC<AnimatedScreenProps> = ({ 
  children, 
  isActive, 
  direction = 'right' 
}) => {
  const slideAnim = useRef(new Animated.Value(isActive ? 0 : width)).current;

  useEffect(() => {
    if (isActive) {
      // Slide in from right or left
      slideAnim.setValue(direction === 'right' ? width : -width);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      // Slide out to opposite direction
      Animated.timing(slideAnim, {
        toValue: direction === 'right' ? -width : width,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isActive, direction, slideAnim]);

  return (
    <Animated.View
      style={{
        flex: 1,
        position: isActive ? 'relative' : 'absolute',
        width: '100%',
        height: '100%',
        display: isActive ? 'flex' : 'none',
      }}
    >
      {children}
    </Animated.View>
  );
};

export default AnimatedScreen;