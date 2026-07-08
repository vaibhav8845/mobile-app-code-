import React from 'react';
import { View, Text, Image, StyleSheet, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  INTERN_COLORS, INTERN_SEMANTIC, INTERN_FONT_SIZE, INTERN_FONT_WEIGHT,
} from '../../constants/ui.constants';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_MAP: Record<AvatarSize, number> = { xs: 24, sm: 32, md: 44, lg: 56, xl: 80 };
const FS_MAP: Record<AvatarSize, number> = { xs: 10, sm: 12, md: 16, lg: 20, xl: 28 };

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: AvatarSize;
  style?: ViewStyle;
  online?: boolean;
}

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name
    .trim()
    .split(/\s+/)
    .map(part => part.trim())
    .filter(Boolean);

  if (parts.length === 0) return '?';

  const firstInitial = parts[0]?.charAt(0) ?? '';
  const lastInitial = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : '';
  const initials = `${firstInitial}${lastInitial}`.trim();

  return initials ? initials.toUpperCase() : '?';
}

const GRADIENTS: string[][] = [
  [INTERN_COLORS.navy[700], INTERN_COLORS.navy[500]],
  [INTERN_COLORS.crimson[700], INTERN_COLORS.crimson[500]],
  ['#7C3AED', '#8B5CF6'],
  ['#0369A1', '#0EA5E9'],
  ['#059669', '#10B981'],
];

function getGradient(name?: string): string[] {
  if (!name) return GRADIENTS[0];
  const idx = name.charCodeAt(0) % GRADIENTS.length;
  return GRADIENTS[idx];
}

export function InternAvatar({ uri, name, size = 'md', style, online }: AvatarProps) {
  const dim = SIZE_MAP[size];
  const fs = FS_MAP[size];
  const initials = getInitials(name);
  const gradient = getGradient(name);
  const borderRadius = dim / 2;

  return (
    <View style={[{ width: dim, height: dim }, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: dim, height: dim, borderRadius }}
          resizeMode="cover"
        />
      ) : (
        <LinearGradient
          colors={gradient}
          style={{ width: dim, height: dim, borderRadius, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontSize: fs, fontWeight: INTERN_FONT_WEIGHT.bold, color: '#fff', letterSpacing: 0.5 }}>
            {initials}
          </Text>
        </LinearGradient>
      )}
      {online && (
        <View style={[s.onlineDot, { width: dim * 0.28, height: dim * 0.28, borderRadius: dim * 0.14 }]} />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: INTERN_COLORS.success[500],
    borderWidth: 2,
    borderColor: INTERN_SEMANTIC.surface,
  },
});

export default InternAvatar;
