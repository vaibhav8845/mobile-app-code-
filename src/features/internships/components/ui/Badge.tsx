import React from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import {
  INTERN_SEMANTIC, INTERN_COLORS, INTERN_RADIUS,
  INTERN_FONT_SIZE, INTERN_FONT_WEIGHT, INTERN_SPACING,
} from '../../constants/ui.constants';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'navy' | 'purple';
type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  style?: ViewStyle;
  dot?: boolean;
}

const CONFIG: Record<BadgeVariant, { bg: string; text: string }> = {
  default: { bg: INTERN_COLORS.neutral[100], text: INTERN_COLORS.neutral[600] },
  success: { bg: INTERN_COLORS.success[100], text: INTERN_COLORS.success[600] },
  warning: { bg: INTERN_COLORS.warning[100], text: INTERN_COLORS.warning[600] },
  error:   { bg: INTERN_COLORS.crimson[100], text: INTERN_COLORS.crimson[600] },
  info:    { bg: INTERN_COLORS.info[100],    text: INTERN_COLORS.info[600] },
  navy:    { bg: INTERN_COLORS.navy[100],    text: INTERN_COLORS.navy[700] },
  purple:  { bg: INTERN_COLORS.purple[100],  text: INTERN_COLORS.purple[600] },
};

export const INTERN_STATUS_VARIANT: Record<string, BadgeVariant> = {
  PENDING:     'warning',
  APPLIED:     'info',
  REVIEWED:    'navy',
  SHORTLISTED: 'success',
  INTERVIEW:   'purple',
  OFFERED:     'success',
  ACCEPTED:    'success',
  REJECTED:    'error',
  WITHDRAWN:   'default',
};

export function InternBadge({ label, variant = 'default', size = 'sm', style, dot }: BadgeProps) {
  const { bg, text } = CONFIG[variant];
  const isSm = size === 'sm';
  return (
    <View style={[
      s.base,
      {
        backgroundColor: bg,
        paddingHorizontal: isSm ? INTERN_SPACING.sm : INTERN_SPACING.md,
        paddingVertical: isSm ? 3 : 5,
      },
      style,
    ]}>
      {dot && <View style={[s.dot, { backgroundColor: text }]} />}
      <Text style={[s.label, { color: text, fontSize: isSm ? INTERN_FONT_SIZE.xs : INTERN_FONT_SIZE.sm }]}>
        {label}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: INTERN_RADIUS.full,
    gap: 4,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontWeight: INTERN_FONT_WEIGHT.semibold, letterSpacing: 0.2 },
});

export default InternBadge;
