import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';

type InternPageLoaderProps = {
  title?: string;
  subtitle?: string;
  icon?: string;
};

export default function InternPageLoader({
  title = 'Loading internships',
  subtitle = 'Preparing your internship experience.',
  icon = 'briefcase',
}: InternPageLoaderProps): React.ReactElement {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => animation.stop();
  }, [pulse]);

  const outerScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.25],
  });

  const innerScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.15],
  });

  const outerOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.25, 0.05],
  });

  const innerOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.1],
  });

  const iconScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  return (
    <View style={styles.container}>
      <View style={styles.backdropGlow} />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          styles.ringOuter,
          {
            opacity: outerOpacity,
            transform: [{ scale: outerScale }],
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          styles.ringInner,
          {
            opacity: innerOpacity,
            transform: [{ scale: innerScale }],
          },
        ]}
      />

      <View style={styles.card}>
        <Animated.View
          style={{
            transform: [{ scale: iconScale }],
          }}
        >
          <LinearGradient
            colors={[...INTERN_SEMANTIC.gradientHero]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconShell}
          >
            <Ionicons
              name={icon}
              size={38}
              color="#FFFFFF"
            />
          </LinearGradient>
        </Animated.View>

        <Text style={styles.title}>{title}</Text>

        <Text style={styles.subtitle}>
          {subtitle}
        </Text>

        <View style={styles.dotsRow}>
          {[0, 1, 2].map(index => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                {
                  opacity: pulse.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange:
                      index === 0
                        ? [0.3, 1, 0.3]
                        : index === 1
                        ? [1, 0.3, 1]
                        : [0.5, 1, 0.5],
                  }),
                  transform: [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange:
                          index === 0
                            ? [0.8, 1.3, 0.8]
                            : index === 1
                            ? [1.3, 0.8, 1.3]
                            : [1, 1.3, 1],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: INTERN_SEMANTIC.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: INTERN_SPACING.xl,
  },

  backdropGlow: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: INTERN_COLORS.navy[100],
    opacity: 0.35,
  },

  ring: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: INTERN_COLORS.navy[200],
    backgroundColor: INTERN_COLORS.navy[50],
  },

  ringOuter: {
    width: 250,
    height: 250,
    borderRadius: 125,
  },

  ringInner: {
    width: 190,
    height: 190,
    borderRadius: 95,
  },

  card: {
    width: '100%',
    maxWidth: 330,
    alignItems: 'center',
    paddingHorizontal: INTERN_SPACING.xl,
    paddingVertical: INTERN_SPACING['2xl'],
    borderRadius: INTERN_RADIUS['2xl'],
    backgroundColor: INTERN_SEMANTIC.surface,
    borderWidth: 1,
    borderColor: 'rgba(186,202,232,0.8)',
    ...INTERN_SHADOW.lg,
  },

  iconShell: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: INTERN_SPACING.lg,
  },

  title: {
    fontSize: INTERN_FONT_SIZE.xl,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
    textAlign: 'center',
    marginBottom: INTERN_SPACING.xs,
  },

  subtitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 260,
  },

  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',  
    marginTop: INTERN_SPACING.xl,
  },

  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: INTERN_SEMANTIC.accent,
    marginHorizontal: 5,
  },
});