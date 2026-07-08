import React from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, TouchableOpacity,
  Image, Dimensions, Platform, StatusBar,
} from 'react-native';
import { useLang } from './LanguageContext';

const { width } = Dimensions.get('window');

const GameModeSelectionScreen = ({ category, onModeSelect, onBack }) => {
  const { tr } = useLang();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" />
      <View style={styles.container}>
        
        {/* --- PREMIUM HEADER --- */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.iconButton} activeOpacity={0.7} onPress={onBack}>
            <Text style={styles.iconText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{tr.selectMode}</Text>
          {/* Spacer to keep title perfectly centered */}
          <View style={styles.headerSpacer} />
        </View>

        {/* --- CATEGORY BANNER --- */}
        <View style={styles.topBanner}>
          <View style={styles.bannerIconWrapper}>
            {category?.icon && typeof category.icon === 'string' && category.icon.startsWith('http') ? (
              <Image 
                source={{ uri: category.icon }} 
                style={styles.bannerImage}
                resizeMode="contain"
              />
            ) : (
              <Text style={styles.bannerEmoji}>{category?.icon || '🧠'}</Text>
            )}
          </View>
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerSubtitle}>{tr.category}</Text>
            <Text style={styles.bannerTitle}>{category?.name || 'Quick Match'}</Text>
          </View>
        </View>

        {/* --- SECTION TITLE --- */}
        <View style={styles.subtitleContainer}>
          <Text style={styles.subtitle}>{tr.chooseHowToPlay}</Text>
        </View>

        {/* --- GAME MODE CARDS --- */}
        <View style={styles.cardsContainer}>

          {/* Single Player Card */}
          <TouchableOpacity
            style={[styles.card, styles.singlePlayerCard]}
            activeOpacity={0.85}
            onPress={() => onModeSelect('single')}
          >
            <View style={styles.cardIconContainer}>
              <Text style={styles.cardIcon}>🎯</Text>
            </View>
            <Text style={styles.cardTitle}>{tr.singlePlayer}</Text>
            <Text style={styles.cardDescription}>{tr.singlePlayerDesc}</Text>
            
            <View style={[styles.playButton, styles.singlePlayerButton]}>
              <Text style={styles.playButtonText}>{tr.playSolo}</Text>
              <Text style={styles.buttonIcon}>›</Text>
            </View>
          </TouchableOpacity>

          {/* Room (Multiplayer) Card */}
          <TouchableOpacity
            style={[styles.card, styles.roomCard]}
            activeOpacity={0.85}
            onPress={() => onModeSelect('room')}
          >
            <View style={styles.cardIconContainer}>
              <Text style={styles.cardIcon}>⚔️</Text>
            </View>
            <Text style={styles.cardTitle}>{tr.roomBattle}</Text>
            <Text style={styles.cardDescription}>{tr.roomBattleDesc}</Text>
            
            <View style={[styles.playButton, styles.roomButton]}>
              <Text style={styles.playButtonText}>{tr.playFriends}</Text>
              <Text style={styles.buttonIcon}>⚡</Text>
            </View>
          </TouchableOpacity>

        </View>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F2EA', // Premium cream background matching your app
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 30 : 20,
  },
  
  // --- Header ---
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    marginTop: Platform.OS === 'android' ? 10 : 5,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EBE6D8', // Premium soft back button
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1C243B',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  headerSpacer: {
    width: 44, // Matches iconButton width
  },

  // --- Top Banner ---
  topBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    // Soft elegant shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 4,
  },
  bannerIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: '#F9F8F4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
    borderWidth: 1,
    borderColor: '#EBE6D8',
    alignSelf: 'center',
  },
  bannerImage: {
    width: 65,
    height: 65,
  },
  bannerEmoji: {
    fontSize: 50,
  },
  bannerTextContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerSubtitle: {
    fontSize: 11,
    color: '#8A8F9B',
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 4,
    textAlign: 'center',
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#2C3440',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    textAlign: 'center',
  },

  // --- Subtitle ---
  subtitleContainer: {
    marginBottom: 20,
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#4A7A7B', // Soft teal
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    textAlign: 'center',
  },

  // --- Cards ---
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  card: {
    width: (width - 60) / 2, // Half width minus padding/gap
    borderRadius: 28,
    padding: 16,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    // Simulating 3D inner edge
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  singlePlayerCard: {
    backgroundColor: '#375C53', // Deep Premium Teal
    shadowColor: '#375C53',
  },
  roomCard: {
    backgroundColor: '#D46B67', // Premium Coral/Orange
    shadowColor: '#D46B67',
  },
  cardIconContainer: {
    height: 100,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
  },
  cardIcon: {
    fontSize: 48,
    color: '#FFFFFF',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.75)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 16,
    height: 32, // Fixed height to keep buttons perfectly aligned
    fontWeight: '500',
  },
  
  // --- Buttons inside cards ---
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 12,
    borderRadius: 16,
  },
  singlePlayerButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)', // Darker translucent pill
  },
  roomButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  playButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    marginRight: 8,
  },
  iconText: {
    fontSize: 28,
    color: '#2C3440',
    fontWeight: '300',
    marginTop: -2,
  },
  buttonIcon: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '400',
  },
});

export default GameModeSelectionScreen;