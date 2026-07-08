import React, { useRef, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Dimensions, Animated, StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  INTERN_SEMANTIC, INTERN_COLORS, INTERN_FONT_SIZE, INTERN_FONT_WEIGHT,
  INTERN_SPACING, INTERN_RADIUS,
} from '../../constants/ui.constants';
import type { InternAuthScreenProps } from '../../navigation/types';

const { width: W } = Dimensions.get('window');
const ONBOARDING_KEY = 'ia_intern_onboarding_done';

interface Slide {
  id: string;
  icon: string;
  iconBg: string[];
  title: string;
  subtitle: string;
  accent: string;
}

const SLIDES: Slide[] = [
  {
    id: '1',
    icon: 'search',
    iconBg: [INTERN_COLORS.navy[700], INTERN_COLORS.navy[500]],
    title: 'Discover Your\nDream Internship',
    subtitle: 'Browse thousands of internships curated for freshers and students across top companies.',
    accent: INTERN_COLORS.navy[300],
  },
  {
    id: '2',
    icon: 'document-text',
    iconBg: [INTERN_COLORS.crimson[700], INTERN_COLORS.crimson[500]],
    title: 'Apply & Track\nApplications',
    subtitle: 'One-tap apply, real-time status updates, and interview reminders — all in one place.',
    accent: INTERN_COLORS.crimson[300],
  },
  {
    id: '3',
    icon: 'trophy',
    iconBg: ['#7C3AED', '#8B5CF6'],
    title: 'Ace Assessments,\nGet Hired',
    subtitle: 'Sharpen your skills with assessments, build a standout profile, and land the perfect role.',
    accent: '#A78BFA',
  },
];

function SlideItem({ item }: { item: Slide }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1400, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={[ss.slide, { width: W }]}>
      <Animated.View style={[ss.iconContainer, { transform: [{ scale: pulseAnim }] }]}>
        <LinearGradient colors={item.iconBg} style={ss.iconGradient}>
          <Ionicons name={item.icon} size={72} color="#fff" />
        </LinearGradient>
        <View style={[ss.ring, ss.ring1, { borderColor: item.accent + '30' }]} />
        <View style={[ss.ring, ss.ring2, { borderColor: item.accent + '18' }]} />
      </Animated.View>
      <Text style={ss.title}>{item.title}</Text>
      <Text style={ss.subtitle}>{item.subtitle}</Text>
    </View>
  );
}

export default function InternOnboardingScreen({ navigation }: InternAuthScreenProps<'InternOnboarding'>) {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();

  const isLast = activeIndex === SLIDES.length - 1;

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    navigation.replace('InternLogin');
  };

  const handleNext = () => {
    if (isLast) {
      finish();
    } else {
      const next = activeIndex + 1;
      flatRef.current?.scrollToIndex({ index: next });
      setActiveIndex(next);
    }
  };

  return (
    <View style={ss.container}>
      <StatusBar barStyle="dark-content" />

      <View style={[ss.topBar, { paddingTop: insets.top + INTERN_SPACING.sm }]}>
        <TouchableOpacity onPress={finish} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={ss.skip}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={i => i.id}
        renderItem={({ item }) => <SlideItem item={item} />}
        onMomentumScrollEnd={e => setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / W))}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      />

      <View style={[ss.bottom, { paddingBottom: insets.bottom + INTERN_SPACING.xl }]}>
        <View style={ss.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[ss.dot, i === activeIndex && ss.dotActive]} />
          ))}
        </View>

        <TouchableOpacity onPress={handleNext} activeOpacity={0.88} style={ss.cta}>
          <LinearGradient
            colors={[...INTERN_SEMANTIC.gradientHero]}
            style={ss.ctaGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={ss.ctaText}>{isLast ? 'Get Started' : 'Continue'}</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>

        <View style={ss.loginRow}>
          <Text style={ss.loginHint}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.replace('InternLogin')}>
            <Text style={ss.loginLink}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const ss = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  topBar: { paddingHorizontal: INTERN_SPACING.xl, alignItems: 'flex-end' },
  skip: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, fontWeight: INTERN_FONT_WEIGHT.semibold },

  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: INTERN_SPACING['2xl'] },
  iconContainer: {
    marginBottom: INTERN_SPACING['3xl'],
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconGradient: { width: 140, height: 140, borderRadius: 40, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  ring: { position: 'absolute', borderWidth: 2, borderRadius: 999 },
  ring1: { width: 180, height: 180 },
  ring2: { width: 220, height: 220 },

  title: {
    fontSize: INTERN_FONT_SIZE['3xl'],
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: INTERN_SEMANTIC.textPrimary,
    textAlign: 'center',
    lineHeight: INTERN_FONT_SIZE['3xl'] * 1.2,
    marginBottom: INTERN_SPACING.base,
  },
  subtitle: {
    fontSize: INTERN_FONT_SIZE.base,
    color: INTERN_SEMANTIC.textSecondary,
    textAlign: 'center',
    lineHeight: INTERN_FONT_SIZE.base * 1.65,
    maxWidth: 300,
  },

  bottom: { paddingHorizontal: INTERN_SPACING.xl, alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 6, marginBottom: INTERN_SPACING.xl },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: INTERN_COLORS.neutral[300] },
  dotActive: { width: 24, backgroundColor: INTERN_SEMANTIC.primary },

  cta: { width: '100%', borderRadius: INTERN_RADIUS.xl, overflow: 'hidden', marginBottom: INTERN_SPACING.base },
  ctaGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 52, gap: INTERN_SPACING.sm },
  ctaText: { fontSize: INTERN_FONT_SIZE.md, fontWeight: INTERN_FONT_WEIGHT.bold, color: '#fff', letterSpacing: 0.3 },

  loginRow: { flexDirection: 'row', alignItems: 'center' },
  loginHint: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  loginLink: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.semibold },
});
