import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, ScrollView, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import realTimeMatchmaking from '../../services/quiz/realTimeMatchmaking';

const RealTimeMatchmakingDemo = ({ navigation }: any) => {
  const [userId, setUserId] = useState('');
  const [status, setStatus] = useState('Not connected');
  const [logs, setLogs] = useState<string[]>([]);
  const [isInQueue, setIsInQueue] = useState(false);
  const [matchData, setMatchData] = useState<any>(null);

  useEffect(() => {
    loadUserId();
  }, []);

  const loadUserId = async () => {
    try {
      const id = await AsyncStorage.getItem('userId') || '1';
      setUserId(id);
      addLog(`User ID loaded: ${id}`);
    } catch (error) {
      addLog('Error loading user ID');
    }
  };

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 19)]);
  };

  const initializeMatchmaking = () => {
    if (!userId) {
      Alert.alert('Error', 'User ID not found');
      return;
    }

    addLog('🔴 Initializing real-time matchmaking...');
    setStatus('Initializing...');

    realTimeMatchmaking.initialize(userId, {
      onUserOnline: (data) => {
        addLog(`👤 Player online: ${data.user_name}`);
        setStatus(`Opponent detected: ${data.user_name}`);
      },
      onMatchFound: (data) => {
        addLog(`🎉 MATCH FOUND! Game ID: ${data.game_id}`);
        setStatus('Match Found!');
        setMatchData(data);
        setIsInQueue(false);
      },
      onQueueUpdate: (data) => {
        addLog(`📊 Queue position: ${data.queue_position}`);
        setStatus(`In queue - Position: ${data.queue_position}`);
      },
      onError: (error) => {
        addLog(`❌ Error: ${error}`);
        setStatus(`Error: ${error}`);
      }
    });

    setStatus('Initialized');
    addLog('✅ Real-time matchmaking initialized');
  };

  const startMatchmaking = async () => {
    try {
      addLog('🔍 Starting matchmaking...');
      setStatus('Starting matchmaking...');
      setIsInQueue(true);
      setMatchData(null);

      const result = await realTimeMatchmaking.startMatchmaking(
        'Programming Languages',
        'technical'
      );

      if (result.status === 'INSTANT_MATCH') {
        addLog('⚡ INSTANT MATCH!');
        setStatus('Instant Match Found!');
      } else if (result.status === 'WAITING') {
        addLog('⏳ Waiting in queue...');
        setStatus('Waiting for opponent...');
      }

    } catch (error) {
      addLog(`❌ Start error: ${error}`);
      setStatus('Start failed');
      setIsInQueue(false);
    }
  };

  const stopMatchmaking = async () => {
    try {
      addLog('🛑 Stopping matchmaking...');
      await realTimeMatchmaking.stopMatchmaking();
      setStatus('Stopped');
      setIsInQueue(false);
      addLog('✅ Matchmaking stopped');
    } catch (error) {
      addLog(`❌ Stop error: ${error}`);
    }
  };

  const getStatus = async () => {
    try {
      const status = await realTimeMatchmaking.getStatus();
      addLog(`📊 Status: ${JSON.stringify(status)}`);
    } catch (error) {
      addLog(`❌ Status error: ${error}`);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const goToGame = () => {
    if (matchData && matchData.game_id) {
      Alert.alert(
        'Game Found!',
        `Game ID: ${matchData.game_id}\nWould you like to start the game?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Start Game', 
            onPress: () => {
              // Navigate to game screen
              // navigation.navigate('MultiplayerGame', { gameId: matchData.game_id });
              addLog(`🎮 Would navigate to game: ${matchData.game_id}`);
            }
          }
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Real-Time Matchmaking Demo</Text>
        <Text style={styles.userId}>User ID: {userId}</Text>
        <Text style={styles.status}>Status: {status}</Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.button} onPress={initializeMatchmaking}>
          <Text style={styles.buttonText}>Initialize</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={startMatchmaking}
          disabled={isInQueue}
        >
          <Text style={styles.buttonText}>
            {isInQueue ? 'Searching...' : 'Start Matchmaking'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.dangerButton]} 
          onPress={stopMatchmaking}
          disabled={!isInQueue}
        >
          <Text style={styles.buttonText}>Stop</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={getStatus}>
          <Text style={styles.buttonText}>Get Status</Text>
        </TouchableOpacity>
      </View>

      {matchData && (
        <View style={styles.matchContainer}>
          <Text style={styles.matchTitle}>🎉 Match Found!</Text>
          <Text style={styles.matchText}>Game ID: {matchData.game_id}</Text>
          <TouchableOpacity style={styles.gameButton} onPress={goToGame}>
            <Text style={styles.gameButtonText}>Go to Game</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.logsContainer}>
        <View style={styles.logsHeader}>
          <Text style={styles.logsTitle}>Logs ({logs.length})</Text>
          <TouchableOpacity onPress={clearLogs}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.logsScroll}>
          {logs.map((log, index) => (
            <Text key={index} style={styles.logText}>{log}</Text>
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20
  },
  header: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center'
  },
  userId: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 5
  },
  status: {
    fontSize: 16,
    color: '#6A9C96',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '600'
  },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  button: {
    backgroundColor: '#ddd',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 10,
    minWidth: '45%',
    alignItems: 'center'
  },
  primaryButton: {
    backgroundColor: '#6A9C96'
  },
  dangerButton: {
    backgroundColor: '#D8604C'
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14
  },
  matchContainer: {
    backgroundColor: '#e8f5e8',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center'
  },
  matchTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2d5a2d',
    marginBottom: 10
  },
  matchText: {
    fontSize: 14,
    color: '#2d5a2d',
    marginBottom: 15
  },
  gameButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8
  },
  gameButtonText: {
    color: '#fff',
    fontWeight: 'bold'
  },
  logsContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15
  },
  logsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  logsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333'
  },
  clearText: {
    color: '#D8604C',
    fontSize: 14
  },
  logsScroll: {
    flex: 1
  },
  logText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
    fontFamily: 'monospace'
  }
});

export default RealTimeMatchmakingDemo;