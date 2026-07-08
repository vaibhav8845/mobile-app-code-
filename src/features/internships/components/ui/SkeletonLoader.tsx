import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, type ViewStyle } from 'react-native';
import { INTERN_COLORS, INTERN_RADIUS, INTERN_SPACING } from '../../constants/ui.constants';

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function InternSkeleton({
  width = '100%', height = 16, borderRadius = INTERN_RADIUS.sm, style,
}: SkeletonProps) {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  const opacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.85] });

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: INTERN_COLORS.neutral[200], opacity }, style]}
    />
  );
}

export function InternSkeletonOpportunityCard() {
  return (
    <View style={sk.card}>
      <View style={sk.row}>
        <InternSkeleton width={48} height={48} borderRadius={INTERN_RADIUS.md} />
        <View style={{ flex: 1, marginLeft: INTERN_SPACING.md, gap: INTERN_SPACING.xs }}>
          <InternSkeleton width="70%" height={14} />
          <InternSkeleton width="50%" height={12} />
        </View>
      </View>
      <View style={{ gap: INTERN_SPACING.xs, marginTop: INTERN_SPACING.sm }}>
        <InternSkeleton height={12} />
        <InternSkeleton width="80%" height={12} />
      </View>
      <View style={[sk.row, { marginTop: INTERN_SPACING.md, gap: INTERN_SPACING.sm }]}>
        <InternSkeleton width={60} height={24} borderRadius={INTERN_RADIUS.full} />
        <InternSkeleton width={80} height={24} borderRadius={INTERN_RADIUS.full} />
        <InternSkeleton width={70} height={24} borderRadius={INTERN_RADIUS.full} />
      </View>
    </View>
  );
}

export function InternSkeletonStatCard() {
  return (
    <View style={[sk.card, { flex: 1 }]}>
      <InternSkeleton width={40} height={40} borderRadius={INTERN_RADIUS.md} />
      <InternSkeleton width={60} height={24} style={{ marginTop: INTERN_SPACING.sm }} borderRadius={INTERN_RADIUS.sm} />
      <InternSkeleton width={80} height={12} style={{ marginTop: INTERN_SPACING.xs }} />
    </View>
  );
}

const sk = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
});

export default InternSkeleton;
