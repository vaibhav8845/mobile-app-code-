import React from 'react';
import {View, TouchableOpacity, StyleSheet, Text, Platform} from 'react-native';
import {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {COLORS} from '../constants/theme';

const iconForRoute: Record<string, string> = {
  Dashboard: 'home-variant-outline',
  Interview: 'microphone',
  Resume: 'file-document-outline',
  Library: 'layers-outline',
  Subscription: 'credit-card-outline',
  Internship: 'briefcase-outline',
  Profile: 'account',
  Home: 'home-variant-outline',
};

const activeIconForRoute: Record<string, string> = {
  Dashboard: 'home-variant',
  Interview: 'microphone',
  Resume: 'file-document',
  Library: 'layers',
  Subscription: 'credit-card',
  Internship: 'briefcase',
  Profile: 'account',
  Home: 'home-variant',
};

const labelForRoute: Record<string, string> = {
  Dashboard: 'Home',
  Interview: 'Interview',
  Resume: 'Resume',
  Library: 'Library',
  Subscription: 'Plan',
  Internship: 'Internship',
  Profile: 'Profile',
  Home: 'Home',
};

const CustomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index];

  // Let the internship module show its own bottom navigation.
  if (activeRoute?.name === 'Internship') {
    return null;
  }

  return (
    <View style={[styles.wrapper, {paddingBottom: Math.max(insets.bottom, 10)}]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name as never);
            }
          };

          const iconName = isFocused 
            ? (activeIconForRoute[route.name] ?? iconForRoute[route.name] ?? 'circle')
            : (iconForRoute[route.name] ?? 'circle-outline');
          const label = labelForRoute[route.name] ?? route.name;

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={styles.item}
              activeOpacity={0.7}
            >
              <View style={styles.inner}>
                {/* Consistent icon container with fixed dimensions */}
                <View style={styles.iconContainer}>
                  {isFocused ? (
                    <View style={styles.activeBackground}>
                      <Icon 
                        name={iconName} 
                        size={22} 
                        color={COLORS.textWhite} 
                      />
                    </View>
                  ) : (
                    <Icon
                      name={iconName}
                      size={24}
                      color={COLORS.textSecondary}
                    />
                  )}
                </View>

                <Text
                  style={[
                    styles.label,
                    {
                      color: isFocused ? COLORS.profile : COLORS.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingTop: 8,
  },

  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },

  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Fixed size container - prevents jumping
  iconContainer: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeBackground: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.profile,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.profile,
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },

  label: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
    fontWeight: '500',
  },
});

export default CustomTabBar;
