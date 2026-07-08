import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../constants/ui.constants';
import { useInternActivityCountsStore } from '../store/activity-counts.store';
import type { InternshipBottomTabParamList } from './types';

const ICONS: Record<keyof InternshipBottomTabParamList, { active: string; inactive: string; label: string }> = {
  InternHome: { active: 'home', inactive: 'home-outline', label: 'Home' },
  InternExplore: { active: 'search', inactive: 'search-outline', label: 'Explore' },
  InternApplications: { active: 'document-text', inactive: 'document-text-outline', label: 'Applications' },
  InternNotifications: { active: 'notifications', inactive: 'notifications-outline', label: 'Alerts' },
  InternProfile: { active: 'person', inactive: 'person-outline', label: 'Profile' },
};

export default function InternshipTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 390;
  const unreadNotifications = useInternActivityCountsStore(state => state.unreadNotifications);
  const refreshCounts = useInternActivityCountsStore(state => state.refreshCounts);

  useEffect(() => {
    refreshCounts().catch(() => {});
  }, [refreshCounts]);

  const labels: Record<keyof InternshipBottomTabParamList, string> = isCompact
    ? {
        InternHome: 'Home',
        InternExplore: 'Explore',
        InternApplications: 'Apps',
        InternNotifications: 'Alerts',
        InternProfile: 'Profile',
      }
    : {
        InternHome: 'Home',
        InternExplore: 'Explore',
        InternApplications: 'Applications',
        InternNotifications: 'Alerts',
        InternProfile: 'Profile',
      };

  const handleBackToInterviewAxis = () => {
    const parent = navigation.getParent();
    parent?.navigate('Dashboard' as never);
  };

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <TouchableOpacity style={styles.backChip} onPress={handleBackToInterviewAxis} activeOpacity={0.85}>
        <Ionicons name="arrow-back-outline" size={16} color="#fff" />
        <Text style={styles.backChipText}>Back to InterviewAxis</Text>
      </TouchableOpacity>

      <View style={[styles.bar, isCompact && styles.barCompact]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const meta = ICONS[route.name as keyof InternshipBottomTabParamList];

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            refreshCounts().catch(() => {});

            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name as never);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              style={[styles.item, isCompact && styles.itemCompact]}
              onPress={onPress}
              activeOpacity={0.8}
            >
              <View style={[styles.iconWrap, isCompact && styles.iconWrapCompact, focused && styles.iconWrapActive]}>
                <Ionicons
                  name={focused ? meta.active : meta.inactive}
                  size={isCompact ? 18 : 20}
                  color={focused ? '#fff' : INTERN_SEMANTIC.textTertiary}
                />
                {route.name === 'InternNotifications' && unreadNotifications > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[styles.label, isCompact && styles.labelCompact, focused && styles.labelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {labels[route.name as keyof InternshipBottomTabParamList] ?? meta.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: INTERN_SPACING.base,
    paddingTop: INTERN_SPACING.sm,
    backgroundColor: 'transparent',
  },
  backChip: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: INTERN_SEMANTIC.primary,
    borderRadius: INTERN_RADIUS.full,
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.xs,
    marginBottom: INTERN_SPACING.sm,
    ...INTERN_SHADOW.sm,
  },
  backChipText: {
    color: '#fff',
    fontSize: INTERN_FONT_SIZE.xs,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...INTERN_SHADOW.md,
  },
  barCompact: {
    paddingHorizontal: 4,
    borderRadius: 24,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    paddingHorizontal: 2,
  },
  itemCompact: {
    paddingHorizontal: 1,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  iconWrapCompact: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  iconWrapActive: {
    backgroundColor: INTERN_SEMANTIC.primary,
    ...INTERN_SHADOW.sm,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -1,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: INTERN_SEMANTIC.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: INTERN_SEMANTIC.surface,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    lineHeight: 11,
  },
  label: {
    marginTop: 2,
    fontSize: 11,
    color: INTERN_SEMANTIC.textSecondary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
    textAlign: 'center',
    minWidth: 0,
  },
  labelCompact: {
    fontSize: 10,
  },
  labelActive: {
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
});
