import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Platform } from 'react-native';
import { useLang } from '../../screens/quiz/LanguageContext';

interface BottomNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const BottomNavigation: React.FC<BottomNavigationProps> = ({ activeTab, onTabChange }) => {
  const { tr } = useLang();

  const tabs = [
    { tab: 'home',          emoji: '🏠', label: tr.home },
    { tab: 'categoriesList',emoji: '⊞',  label: tr.browse },
    { tab: 'leaderboard',   emoji: '🏆', label: tr.leaderboard },
    { tab: 'profile',       emoji: '👤', label: tr.editProfile },
  ];

  return (
    <View style={styles.bottomNavContainer}>
      <View style={styles.navContent}>
        {tabs.map(({ tab, emoji, label }) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={isActive ? styles.navItemActive : styles.navItem}
              onPress={() => onTabChange(tab)}
              activeOpacity={0.7}
            >
              <Text style={styles.navEmoji}>{emoji}</Text>
              {isActive && <Text style={styles.navTextActive} numberOfLines={1}>{label}</Text>}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomNavContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 25 : 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  navContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  navItemActive: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#375C53',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#375C53',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  navEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  navTextActive: {
    color: '#FFF',
    fontWeight: '600',
    marginLeft: 6,
    fontSize: 11,
    flexShrink: 1,
    numberOfLines: 1,
  },
});

export default BottomNavigation;