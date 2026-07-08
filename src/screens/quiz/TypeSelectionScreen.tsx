import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { useLang } from './LanguageContext';

const { width } = Dimensions.get('window');

const TypeSelectionScreen = ({ onSelect, onBack }: { onSelect: (type: string) => void; onBack?: () => void }) => {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const { tr } = useLang();

  const types = [
    { 
      id: 'technical', 
      icon: '💻', 
      color: '#275B5E', 
    },
    { 
      id: 'non-technical', 
      icon: '📚', 
      color: '#D18431', 
    }
  ];

  const handleSelect = (type: string) => {
    setSelectedType(type);
    // Remove timeout delay to prevent dashboard redirect
    onSelect(type);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        {/* Header */}
        <View style={styles.header}>
          {onBack ? (
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Text style={styles.backBtnText}>←</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerSpacer} />
          )}
          <Text style={styles.headerTitle}>{tr.chooseQuizType}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Top Banner */}
        <View style={styles.topBanner}>
          <Text style={styles.bannerEmoji}>🎯</Text>
          <Text style={styles.bannerTitle}>{tr.quizCategories}</Text>
        </View>

        {/* Subtitle */}
        <Text style={styles.subtitle}>{tr.selectPreferredType}</Text>

        {/* Type Cards Container */}
        <View style={styles.cardsContainer}>
          
          {/* Technical Card */}
          <TouchableOpacity 
            style={[styles.card, { backgroundColor: types[0].color }]} 
            activeOpacity={0.9}
            onPress={() => handleSelect(types[0].id)}
          >
            <View style={styles.cardImageContainer}>
              <Text style={styles.cardEmoji}>{types[0].icon}</Text>
            </View>
            <Text style={styles.cardTitle}>{tr.technical}</Text>
            <Text style={styles.cardDescription}>{tr.technicalDesc}</Text>
            <View style={[styles.playButton, styles.technicalButton]}>
              <Text style={styles.playButtonText}>{tr.select}</Text>
              <Text style={styles.arrowIcon}>→</Text>
            </View>
          </TouchableOpacity>

          {/* Non-Technical Card */}
          <TouchableOpacity 
            style={[styles.card, { backgroundColor: types[1].color }]} 
            activeOpacity={0.9}
            onPress={() => handleSelect(types[1].id)}
          >
            <View style={styles.cardImageContainer}>
              <Text style={styles.cardEmoji}>{types[1].icon}</Text>
            </View>
            <Text style={styles.cardTitle}>{tr.nonTechnical}</Text>
            <Text style={styles.cardDescription}>{tr.nonTechnicalDesc}</Text>
            <View style={[styles.playButton, styles.nonTechnicalButton]}>
              <Text style={styles.playButtonText}>{tr.select}</Text>
              <Text style={styles.arrowIcon}>→</Text>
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
    backgroundColor: '#FAF7F2', // Light cream background with subtle gradient feel
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  // --- Header ---
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
    marginTop: Platform.OS === 'android' ? 20 : 0,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  headerSpacer: {
    width: 48,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  backBtnText: {
    fontSize: 20,
    color: '#0F172A',
    fontWeight: '700',
  },
  // --- Top Banner (Neumorphism Style) ---
  topBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 25,
    // Neumorphism soft shadow effect
    shadowColor: '#D1C4B8',
    shadowOffset: { width: -5, height: -5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    // Inner shadow effect simulation
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  bannerEmoji: {
    fontSize: 80,
    marginBottom: 10,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  // --- Subtitle ---
  subtitle: {
    fontSize: 16,
    color: '#334155',
    textAlign: 'center',
    marginBottom: 25,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  // --- Cards (Neumorphism + 3D Effect) ---
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  card: {
    width: (width - 55) / 2, // Half width minus padding and gap
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    // Neumorphism soft shadows
    shadowColor: '#D1C4B8',
    shadowOffset: { width: -8, height: -8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 15,
    // 3D box border effect for premium feel
    borderWidth: 2,
    borderTopColor: 'rgba(255,255,255,0.4)',
    borderLeftColor: 'rgba(255,255,255,0.3)',
    borderRightColor: 'rgba(0,0,0,0.15)',
    borderBottomColor: 'rgba(0,0,0,0.25)',
  },
  cardImageContainer: {
    height: 90,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  cardEmoji: {
    fontSize: 60,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 16,
    height: 32, // Fixed height to keep buttons aligned even if text wraps differently
  },
  // --- Buttons (Soft UI Style) ---
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    // Soft inset effect
    shadowColor: 'rgba(0,0,0,0.3)',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 2,
  },
  technicalButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)', // Dark translucent pill
  },
  nonTechnicalButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.15)', // Slightly lighter translucent pill
  },
  playButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
    marginRight: 6,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  arrowIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 6,
  },
});

export default TypeSelectionScreen;