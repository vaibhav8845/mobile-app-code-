import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useInternAuthStore } from '../../store/auth.store';
import {
  INTERN_SEMANTIC, INTERN_FONT_SIZE, INTERN_FONT_WEIGHT, INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternAuthScreenProps } from '../../navigation/types';

function IALogo({ size = 64 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        position: 'absolute', top: 0, left: size * 0.12,
        width: size * 0.2, height: size * 0.2, borderRadius: size * 0.1,
        backgroundColor: INTERN_SEMANTIC.accent,
      }} />
      <View style={{
        position: 'absolute', top: size * 0.28, left: size * 0.12,
        width: size * 0.2, height: size * 0.6, borderRadius: size * 0.1,
        backgroundColor: '#fff',
      }} />
      <View style={{ position: 'absolute', right: 0, bottom: 0, width: size * 0.58, height: size, alignItems: 'center' }}>
        <View style={{
          width: 0, height: 0,
          borderLeftWidth: size * 0.29, borderRightWidth: size * 0.29,
          borderBottomWidth: size * 0.82,
          borderLeftColor: 'transparent', borderRightColor: 'transparent',
          borderBottomColor: 'rgba(255,255,255,0.95)',
        }} />
        <View style={{
          position: 'absolute', bottom: size * 0.25,
          width: size * 0.38, height: size * 0.1,
          backgroundColor: INTERN_SEMANTIC.gradientHero[0],
          borderRadius: 2,
        }} />
      </View>
    </View>
  );
}

export default function InternSplashScreen({ navigation }: InternAuthScreenProps<'InternSplash'>) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const restoreSession = useInternAuthStore(s => s.restoreSession);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 100, useNativeDriver: true }),
    ]).start();

    const bootstrap = async () => {
      await restoreSession();
      const { isAuthenticated } = useInternAuthStore.getState();
      await new Promise<void>(resolve => setTimeout(resolve, 1800));
      if (!isAuthenticated) {
        navigation.replace('InternLogin');
      }
    };

    bootstrap();
  }, [fadeAnim, navigation, restoreSession, scaleAnim]);

  return (
    <LinearGradient colors={[...INTERN_SEMANTIC.gradientHero]} style={s.fill}>
      <Animated.View style={[s.center, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <IALogo size={80} />
        <Text style={s.brand}>Intern Axis</Text>
        <Text style={s.tagline}>Your Internship Journey Starts Here</Text>
      </Animated.View>

      <View style={s.bottomRow}>
        {[0, 1, 2].map(i => (
          <View key={i} style={[s.dot, i === 0 && s.dotActive]} />
        ))}
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: INTERN_SPACING.md },
  brand: {
    fontSize: INTERN_FONT_SIZE['3xl'],
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: '#ffffff',
    letterSpacing: 0.5,
    marginTop: INTERN_SPACING.lg,
  },
  tagline: {
    fontSize: INTERN_FONT_SIZE.base,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: INTERN_FONT_WEIGHT.medium,
    letterSpacing: 0.3,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: INTERN_SPACING['3xl'],
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotActive: { width: 20, backgroundColor: '#fff' },
});
