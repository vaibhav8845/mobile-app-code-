import React from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { INTERN_SEMANTIC, INTERN_RADIUS, INTERN_SPACING, INTERN_SHADOW } from '../../constants/ui.constants';

type Variant = 'elevated' | 'outlined' | 'flat';

export interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  variant?: Variant;
  padding?: number;
}

export function InternCard({ children, style, onPress, variant = 'elevated', padding }: CardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        s.base,
        variant === 'elevated' && s.elevated,
        variant === 'outlined' && s.outlined,
        variant === 'flat' && s.flat,
        padding !== undefined && { padding },
        pressed && onPress && { opacity: 0.88, transform: [{ scale: 0.99 }] },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: {
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    backgroundColor: INTERN_SEMANTIC.surface,
  },
  elevated: { ...INTERN_SHADOW.md },
  outlined: { borderWidth: 1, borderColor: INTERN_SEMANTIC.border },
  flat: { backgroundColor: INTERN_SEMANTIC.background },
});

export default InternCard;
