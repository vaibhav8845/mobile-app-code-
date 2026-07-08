import React, { useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView } from 'react-native';
import { API_BASE } from '../../services/quiz/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MultiplayerResultScreen = ({ result, gameId, onHome }: any) => {
  const isWinner = result.myScore > result.opponentScore;
  const isDraw = result.myScore === result.opponentScore;

  useEffect(() => {
    finishGame();
  }, []);

  const finishGame = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      await fetch(`${API_BASE}/game/finish/${gameId}`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
    } catch (error) {
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.resultTitle}>
          {isDraw ? '🤝 Draw!' : isWinner ? '🏆 Victory!' : '😔 Defeat'}
        </Text>

        <View style={styles.scoreContainer}>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreLabel}>Your Score</Text>
            <Text style={[styles.scoreValue, isWinner && styles.winnerScore]}>
              {result.myScore}
            </Text>
          </View>

          <Text style={styles.vs}>VS</Text>

          <View style={styles.scoreCard}>
            <Text style={styles.scoreLabel}>Opponent</Text>
            <Text style={[styles.scoreValue, !isWinner && !isDraw && styles.winnerScore]}>
              {result.opponentScore}
            </Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>
            {isWinner ? 'Great job! You won this battle!' : 
             isDraw ? 'Evenly matched!' : 
             'Better luck next time!'}
          </Text>
        </View>

        <TouchableOpacity style={styles.homeButton} onPress={onHome}>
          <Text style={styles.homeButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF5EF' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  resultTitle: { fontSize: 36, fontWeight: 'bold', marginBottom: 40 },
  scoreContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 40 },
  scoreCard: { alignItems: 'center', backgroundColor: '#FFF', padding: 30, borderRadius: 20, minWidth: 120, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  scoreLabel: { fontSize: 14, color: '#666', marginBottom: 10 },
  scoreValue: { fontSize: 48, fontWeight: 'bold', color: '#333' },
  winnerScore: { color: '#6A9C96' },
  vs: { fontSize: 24, fontWeight: 'bold', color: '#999', marginHorizontal: 20 },
  statsContainer: { marginBottom: 40 },
  statsText: { fontSize: 16, color: '#666', textAlign: 'center' },
  homeButton: { backgroundColor: '#6A9C96', paddingVertical: 16, paddingHorizontal: 60, borderRadius: 30, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 5, elevation: 5 },
  homeButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' }
});

export default MultiplayerResultScreen;
