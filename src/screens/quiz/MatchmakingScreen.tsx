import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, SafeAreaView, TouchableOpacity, Alert, FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { multiplayerApi } from '../../services/quiz/multiplayerApi';
import realTimeMatchmaking from '../../services/quiz/realTimeMatchmaking';
import { UserIdFixer } from '../../services/quiz/userIdFixer';

const MatchmakingScreen = ({ category, onMatchFound, onBack }: any) => {
  const [status, setStatus] = useState('Initializing...');
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(30);
  const [isWaiting, setIsWaiting] = useState(true);
  const [queuePosition, setQueuePosition] = useState(0);
  const [opponentsOnline, setOpponentsOnline] = useState(0);
  const [useRealTime, setUseRealTime] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    initializeMatchmaking();
    
    // Fetch online users every 3 seconds
    const onlineUsersInterval = setInterval(() => {
      fetchOnlineUsers();
    }, 3000);
    
    return () => {
      // Cleanup on unmount
      stopPolling();
      realTimeMatchmaking.disconnect();
      clearInterval(onlineUsersInterval);
    };
  }, []);

  const getCategoryFallback = () => {
    // If no category is selected, use a default that likely exists
    if (!category || !category.name) {
      return {
        name: 'JavaScript',
        type: 'technical'
      };
    }
    return {
      name: category.name,
      type: category.type || 'technical'
    };
  };

  const fetchOnlineUsers = async () => {
    try {
      const { name, type } = getCategoryFallback();
      const result = await realTimeMatchmaking.getOnlineUsers(name, type);
      setOnlineUsers(result.online_users || []);
      setOpponentsOnline(result.count || 0);
    } catch (error) {
    }
  };

  const initializeMatchmaking = async () => {
    try {
      // Get userId with fallback methods
      const userId = await UserIdFixer.getUserId();
      
      if (!userId) {
        setError('Please login again to continue.');
        return;
      }

      // Initialize real-time matchmaking
      realTimeMatchmaking.initialize(userId, {
        onUserOnline: (data) => {
          setOpponentsOnline(prev => prev + 1);
          setStatus(`Opponent detected: ${data.user_name}`);
        },
        onMatchFound: (matchData) => {
          setStatus('Match Found! Starting game...');
          setTimeout(() => {
            const opponentId = matchData.player1_id === userId ? matchData.player2_id : matchData.player1_id;
            onMatchFound({
              gameId: matchData.game_id,
              opponent: {
                id: opponentId,
                name: matchData.opponent?.name || 'Real Player'
              },
              isBot: false
            });
          }, 2000);
        },
        onQueueUpdate: (data) => {
          setQueuePosition(data.queue_position || 1);
          setStatus(`Looking for opponent... Position: ${data.queue_position || 1}`);
        },
        onError: (errorMsg) => {
          setError(errorMsg);
        }
      });

      // Start real-time matchmaking
      startRealTimeMatchmaking(userId);
      
    } catch (err) {
      setError('Failed to initialize matchmaking');
    }
  };

  const startRealTimeMatchmaking = async (userId: string) => {
    try {
      setStatus('🔍 Searching for real opponents...');
      
      const { name, type } = getCategoryFallback();
      const result = await realTimeMatchmaking.startMatchmaking(name, type);
      
      if (result.status === 'INSTANT_MATCH' && result.game_id) {
        // Instant match found - show match found screen
        setStatus('Match Found!');
        setTimeout(() => {
          onMatchFound({
            gameId: result.game_id,
            opponent: result.opponent,
            isBot: result.is_bot || false
          });
        }, 1000);
      } else if (result.status === 'WAITING') {
        // In queue, waiting for opponent - START POLLING
        setStatus('⏳ Waiting for opponent to join...');
        setQueuePosition(result.queue_position || 1);
        
        // Start countdown timer
        startCountdownTimer();
        
        // Start polling for match (check every 2 seconds)
        startPollingForMatch(userId);
        
        // Fallback to bot after 30 seconds
        setTimeout(async () => {
          if (realTimeMatchmaking.isInMatchmakingQueue()) {
            stopPolling();
            await realTimeMatchmaking.stopMatchmaking();
            assignBot();
          }
        }, 30000);
      } else if (result.game_id) {
        // Direct game response (bot or existing game)
        setStatus('Game Ready!');
        setTimeout(() => {
          onMatchFound({
            gameId: result.game_id,
            opponent: result.opponent,
            isBot: result.is_bot !== false
          });
        }, 1000);
      }
      
    } catch (error) {
      setError('Real-time matchmaking failed. Trying bot assignment...');
      setTimeout(() => {
        setError('');
        assignBot();
      }, 2000);
    }
  };

  // Polling interval reference
  let pollingInterval: any = null;

  const startPollingForMatch = async (userId: string) => {
    
    pollingInterval = setInterval(async () => {
      try {
        const { name, type } = getCategoryFallback();
        
        const response = await fetch(`https://adminquiz.interviewaxis.com/api/matchmaking/check-match`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${await AsyncStorage.getItem('token')}`
          },
          body: JSON.stringify({
            user_id: userId,
            category: name,
            type: type
          })
        });

        if (response.ok) {
          const result = await response.json();
          
          if (result.match_found && result.game_id) {
            stopPolling();
            await realTimeMatchmaking.stopMatchmaking();
            
            setStatus('Match Found!');
            setTimeout(() => {
              onMatchFound({
                gameId: result.game_id,
                opponent: result.opponent,
                isBot: result.is_bot || false
              });
            }, 1000);
          }
        }
      } catch (error) {
      }
    }, 2000);
  };

  const stopPolling = () => {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
  };

  const assignBot = async () => {
    try {
      setStatus('🤖 Assigning bot opponent...');
      setIsWaiting(false);
      setUseRealTime(false);
      
      // First, ensure we're completely out of real-time matchmaking
      await realTimeMatchmaking.stopMatchmaking();
      
      // Small delay to ensure cleanup is complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Try to abandon any existing game first
      try {
        const userId = await UserIdFixer.getUserId();
        if (userId) {
          const abandonResponse = await fetch(`https://adminquiz.interviewaxis.com/api/matchmaking/abandon`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Authorization': `Bearer ${await AsyncStorage.getItem('token')}`
            },
            body: JSON.stringify({ user_id: userId })
          });
        }
      } catch (abandonError) {
      }
      
      const { name, type } = getCategoryFallback();
      const result = await multiplayerApi.joinMatchmaking(name, type);
      
      if (result && result.game_id) {
        setStatus('Bot assigned!');
        
        // Check if this is an existing game or new game
        if (result.message && result.message.includes('already in an active game')) {
          setStatus('Resuming existing game...');
        } else {
          setStatus('New bot game created!');
        }
        
        setTimeout(() => {
          onMatchFound({
            gameId: result.game_id,
            opponent: result.opponent,
            isBot: result.is_bot !== false // Treat as bot unless explicitly false
          });
        }, 1500);
      } else {
        setError('Failed to assign bot');
      }
    } catch (err: any) {
      setError(err.message || 'Bot assignment failed');
    }
  };

  const startCountdownTimer = () => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleCancel = async () => {
    try {
      if (useRealTime && realTimeMatchmaking.isInMatchmakingQueue()) {
        await realTimeMatchmaking.stopMatchmaking();
      }
      onBack();
    } catch (error) {
      onBack();
    }
  };

  const switchToBot = () => {
    Alert.alert(
      'Switch to Bot',
      'Skip waiting and play with AI opponent?',
      [
        { text: 'Keep Waiting', style: 'cancel' },
        { 
          text: 'Play with Bot', 
          onPress: async () => {
            if (realTimeMatchmaking.isInMatchmakingQueue()) {
              await realTimeMatchmaking.stopMatchmaking();
            }
            assignBot();
          }
        }
      ]
    );
  };

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => {
            setError('');
            initializeMatchmaking();
          }}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={onBack}>
            <Text style={styles.cancelText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{useRealTime ? '🔍' : '🤖'}</Text>
        </View>
        
        <ActivityIndicator size="large" color="#6A9C96" style={styles.loader} />
        
        <Text style={styles.statusText}>{status}</Text>
        <Text style={styles.categoryText}>{getCategoryFallback().name}</Text>
        
        {useRealTime && isWaiting && (
          <View style={styles.realTimeContainer}>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{queuePosition}</Text>
                <Text style={styles.statLabel}>Queue Position</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{opponentsOnline}</Text>
                <Text style={styles.statLabel}>Players Online</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{timeLeft}</Text>
                <Text style={styles.statLabel}>Seconds Left</Text>
              </View>
            </View>
            
            <Text style={styles.realTimeText}>🔴 Real-time matchmaking active</Text>
            
            {onlineUsers.length > 0 && (
              <View style={styles.onlineUsersContainer}>
                <Text style={styles.onlineUsersTitle}>👥 Players Online:</Text>
                <FlatList
                  data={onlineUsers.slice(0, 5)}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={({ item }) => (
                    <View style={styles.userItem}>
                      <Text style={styles.userName}>🟢 {item.name}</Text>
                    </View>
                  )}
                  style={styles.usersList}
                  showsVerticalScrollIndicator={false}
                />
                {onlineUsers.length > 5 && (
                  <Text style={styles.moreUsers}>+{onlineUsers.length - 5} more players...</Text>
                )}
              </View>
            )}
            
            <TouchableOpacity style={styles.switchButton} onPress={switchToBot}>
              <Text style={styles.switchText}>Play with Bot Instead</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {!useRealTime && (
          <View style={styles.botContainer}>
            <Text style={styles.botText}>🤖 Bot matchmaking mode</Text>
            <Text style={styles.infoText}>Assigning AI opponent...</Text>
          </View>
        )}
        
        <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF5EF' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  iconContainer: { marginBottom: 20 },
  icon: { fontSize: 80 },
  loader: { marginVertical: 20 },
  statusText: { fontSize: 20, fontWeight: 'bold', color: '#333', marginTop: 20, textAlign: 'center' },
  categoryText: { fontSize: 16, color: '#6A9C96', marginTop: 10, fontWeight: '600' },
  
  // Real-time matchmaking styles
  realTimeContainer: { alignItems: 'center', marginTop: 20, width: '100%' },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginBottom: 20 },
  statItem: { alignItems: 'center', flex: 1 },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: '#6A9C96' },
  statLabel: { fontSize: 12, color: '#999', marginTop: 5 },
  realTimeText: { fontSize: 14, color: '#D8604C', fontWeight: 'bold', marginBottom: 15 },
  
  // Online users list styles
  onlineUsersContainer: { width: '100%', marginVertical: 15, backgroundColor: '#f8f8f8', borderRadius: 10, padding: 15 },
  onlineUsersTitle: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  usersList: { maxHeight: 120 },
  userItem: { paddingVertical: 5, paddingHorizontal: 10, backgroundColor: '#fff', marginVertical: 2, borderRadius: 5, borderLeftWidth: 3, borderLeftColor: '#4CAF50' },
  userName: { fontSize: 13, color: '#333', fontWeight: '500' },
  moreUsers: { fontSize: 12, color: '#666', textAlign: 'center', marginTop: 8, fontStyle: 'italic' },
  
  // Bot mode styles
  botContainer: { alignItems: 'center', marginTop: 20 },
  botText: { fontSize: 14, color: '#6A9C96', fontWeight: 'bold', marginBottom: 10 },
  
  // Button styles
  switchButton: { 
    backgroundColor: '#f0f0f0', 
    paddingVertical: 10, 
    paddingHorizontal: 20, 
    borderRadius: 20, 
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  switchText: { color: '#666', fontSize: 14, fontWeight: '500' },
  
  infoText: { fontSize: 14, color: '#999', marginTop: 15, textAlign: 'center' },
  errorIcon: { fontSize: 60, marginBottom: 20 },
  errorText: { fontSize: 16, color: '#D8604C', textAlign: 'center', marginBottom: 30 },
  retryButton: { backgroundColor: '#6A9C96', paddingVertical: 12, paddingHorizontal: 40, borderRadius: 25, marginBottom: 15 },
  retryText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  cancelButton: { marginTop: 30, paddingVertical: 12, paddingHorizontal: 30, borderRadius: 25, borderWidth: 2, borderColor: '#D8604C' },
  cancelText: { color: '#D8604C', fontSize: 16, fontWeight: 'bold' }
});

export default MatchmakingScreen;
