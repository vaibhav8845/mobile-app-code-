import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, SafeAreaView, Dimensions, Animated } from 'react-native';

const { width } = Dimensions.get('window');

const PlayerCard = ({ 
  name, 
  imageUrl, 
  score, 
  hasCrown, 
  borderColor, 
  imageSize = 100 
}: any) => {
  return (
    <View style={styles.playerContainer}>
      <View style={styles.avatarWrapper}>
        {hasCrown && (
          <Text style={styles.crownIcon}>👑</Text>
        )}
        <View style={[styles.avatarRing, { borderColor: borderColor }]}>
          <View style={[styles.avatarImage, { width: imageSize, height: imageSize, borderRadius: imageSize / 2 }]}>
            <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
          </View>
        </View>
        <View style={styles.scoreBadgeContainer}>
          <Text style={styles.scoreText}>{score}</Text>
        </View>
      </View>
      <Text style={styles.playerName}>{name}</Text>
      <View style={styles.nameUnderline} />
    </View>
  );
};

const MatchFoundScreen = ({ player1, player2, onCountdownComplete }: any) => {
  const [countdown, setCountdown] = useState(5);
  const scaleAnim = new Animated.Value(0);

  useEffect(() => {
    // Scale animation for VS text
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();

    // Countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeout(() => {
            onCountdownComplete();
          }, 500);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        {/* Top Award Graphic Area */}
        <View style={styles.headerArea}>
          <Text style={styles.matchFoundText}>🎮 Match Found!</Text>
          <Text style={styles.subtitleText}>Get Ready to Battle</Text>
        </View>

        {/* Versus Area */}
        <View style={styles.versusArea}>
          
          {/* Left Player */}
          <PlayerCard 
            name={player1.name}
            score="0"
            hasCrown={false}
            borderColor="#6A9C96"
          />

          {/* VS Text with Animation */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <Text style={styles.vsText}>VS</Text>
          </Animated.View>

          {/* Right Player */}
          <PlayerCard 
            name={player2.name}
            score="0"
            hasCrown={false}
            borderColor="#D8604C"
          />
          
        </View>

        {/* Countdown */}
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownLabel}>Starting in</Text>
          <View style={styles.countdownCircle}>
            <Text style={styles.countdownNumber}>{countdown}</Text>
          </View>
        </View>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF5EF',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 60,
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 40,
  },
  matchFoundText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#0D1F2D',
    marginBottom: 10,
  },
  subtitleText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  versusArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 20,
    marginBottom: 60,
  },
  vsText: {
    fontSize: 36,
    fontWeight: '900',
    color: '#0D1F2D',
    marginHorizontal: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  
  // Player Card Styles
  playerContainer: {
    alignItems: 'center',
    width: width * 0.35,
  },
  avatarWrapper: {
    position: 'relative',
    alignItems: 'center',
    marginBottom: 25,
  },
  crownIcon: {
    fontSize: 40,
    position: 'absolute',
    top: -30,
    zIndex: 10,
  },
  avatarRing: {
    borderWidth: 4,
    borderRadius: 100,
    padding: 4,
    backgroundColor: 'white',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarImage: {
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#666',
  },
  scoreBadgeContainer: {
    position: 'absolute',
    bottom: -15,
    backgroundColor: 'white',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#6A9C96',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
    zIndex: 5,
  },
  scoreText: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#0D1F2D',
  },
  playerName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0D1F2D',
    textAlign: 'center',
    marginBottom: 5,
  },
  nameUnderline: {
    width: '60%',
    height: 2,
    backgroundColor: '#D1D1D1',
    marginTop: 5,
  },

  // Countdown Styles
  countdownContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  countdownLabel: {
    fontSize: 18,
    color: '#666',
    marginBottom: 15,
    fontWeight: '600',
  },
  countdownCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6A9C96',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  countdownNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: 'white',
  },
});

export default MatchFoundScreen;
