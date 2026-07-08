import React from 'react';
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SPACING,
} from '../../constants/ui.constants';

interface HeaderAction {
  icon?: string;
  label: string;
  onPress: () => void;
}

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  leftAction?: HeaderAction;
  rightAction?: HeaderAction;
  children?: React.ReactNode;
}

export default function ScreenHeader({
  title,
  subtitle,
  leftAction,
  rightAction,
  children,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + INTERN_SPACING.md }]}>
      <View style={styles.brandRow}>
        <Image
          source={require('../../../../assets/logo_inter.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      <View style={styles.topRow}>
        {leftAction ? (
          <TouchableOpacity style={styles.iconButton} onPress={leftAction.onPress} activeOpacity={0.8}>
            {leftAction.icon ? <Ionicons name={leftAction.icon} size={18} color={INTERN_SEMANTIC.primary} /> : null}
          </TouchableOpacity>
        ) : null}
        <View style={styles.textBlock}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
        </View>
        {rightAction ? (
          <TouchableOpacity style={styles.actionButton} onPress={rightAction.onPress} activeOpacity={0.8}>
            {rightAction.icon ? <Ionicons name={rightAction.icon} size={15} color={INTERN_SEMANTIC.primary} /> : null}
            <Text style={styles.actionText}>{rightAction.label}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {children ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: INTERN_SEMANTIC.surface,
    paddingHorizontal: INTERN_SPACING.lg,
    paddingBottom: INTERN_SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.border,
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  brandRow: {
    marginBottom: 6,
  },
  logo: {
    width: 170,
    height: 34,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.sm,
    zIndex: 10,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#F0D0D2',
    flexShrink: 0,
  },
  textBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: INTERN_FONT_SIZE.xl,
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.45,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: 8,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#F0D0D2',
    flexShrink: 1,
  },
  actionText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  content: {
    marginTop: INTERN_SPACING.md,
  },
});
