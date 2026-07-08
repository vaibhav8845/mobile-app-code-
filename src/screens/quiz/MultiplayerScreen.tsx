import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity } from 'react-native';
import MatchmakingScreen from './MatchmakingScreen';
import MatchFoundScreen from './MatchFoundScreen';
import MultiplayerGameScreen from './MultiplayerGameScreen';
import MultiplayerResultScreen from './MultiplayerResultScreen';
import UserPresenceService from '../../services/quiz/userPresence';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MultiplayerScreen = ({ category, onBack }: any) => {
  const [screen, setScreen] = useState('matchmaking');
  const [gameData, setGameData] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    initializePresence();
    
    // Cleanup when component unmounts
    return () => {
      cleanupPresence();
    };
  }, []);

  const initializePresence = async () => {
    try {
      // Get user ID
      const storedUserId = await AsyncStorage.getItem('userId');
      if (storedUserId) {
        setUserId(storedUserId);
        
        // Initialize presence service
        UserPresenceService.initialize(storedUserId, {
          onUserOnline: (data) => {
          },
          onUserOffline: (data) => {
          }
        });
        
        // Mark user as online when entering multiplayer
        await UserPresenceService.goOnline(
          category?.name || 'Programming Languages', 
          category?.type || 'technical'
        );
      }
    } catch (error) {
    }
  };

  const cleanupPresence = async () => {
    try {
      // Mark user as offline when leaving multiplayer
      await UserPresenceService.goOffline();
    } catch (error) {
    }
  };

  const handleBack = async () => {
    // Cleanup presence before going back
    await cleanupPresence();
    onBack();
  };

  if (screen === 'matchmaking') {
    return (
      <MatchmakingScreen
        category={category}
        onMatchFound={(data: any) => {
          setGameData(data);
          setScreen('matchFound');
        }}
        onBack={handleBack}
      />
    );
  }

  if (screen === 'matchFound') {
    return (
      <MatchFoundScreen
        player1={{ name: 'You' }}
        player2={{ name: gameData?.opponent?.name || 'Opponent' }}
        onCountdownComplete={() => {
          setScreen('game');
        }}
      />
    );
  }

  if (screen === 'game') {
    return (
      <MultiplayerGameScreen
        gameData={gameData}
        onGameEnd={(res: any) => {
          setResult(res);
          setScreen('result');
        }}
        onBack={handleBack}
      />
    );
  }

  if (screen === 'result') {
    return (
      <MultiplayerResultScreen
        result={result}
        gameId={gameData?.gameId}
        onHome={handleBack}
      />
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF5EF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  backButton: { marginRight: 15 },
  backText: { fontSize: 28, color: '#0D1F2D' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#0D1F2D' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  comingSoon: { fontSize: 80, marginBottom: 20 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#0D1F2D', marginBottom: 15 },
  description: { fontSize: 16, color: '#666', textAlign: 'center' },
});

export default MultiplayerScreen;
