import React from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  INTERN_SEMANTIC, INTERN_COLORS, INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT, INTERN_SPACING,
} from '../../constants/ui.constants';
import { InternButton } from './Button';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
  style?: ViewStyle;
}

export function InternEmptyState({
  icon = 'search-outline', title, description, action, style,
}: EmptyStateProps) {
  return (
    <View style={[s.container, style]}>
      <View style={s.iconWrap}>
        <Ionicons name={icon} size={40} color={INTERN_COLORS.navy[400]} />
      </View>
      <Text style={s.title}>{title}</Text>
      {description && <Text style={s.desc}>{description}</Text>}
      {action && (
        <InternButton
          title={action.label}
          onPress={action.onPress}
          variant="secondary"
          size="md"
          fullWidth
          style={{ marginTop: INTERN_SPACING.lg, maxWidth: 280 }}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: INTERN_SPACING['2xl'],
    paddingVertical: INTERN_SPACING['3xl'],
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: INTERN_COLORS.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: INTERN_SPACING.lg,
  },
  title: {
    fontSize: INTERN_FONT_SIZE.md,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
    textAlign: 'center',
    marginBottom: INTERN_SPACING.sm,
  },
  desc: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    textAlign: 'center',
    lineHeight: INTERN_FONT_SIZE.sm * 1.6,
  },
});

export default InternEmptyState;
