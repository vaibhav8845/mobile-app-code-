import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert, BackHandler } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { multiplayerApi } from '../../services/quiz/multiplayerApi';
import WebSocketService from '../../services/quiz/websocket';

const MultiplayerGameScreen = ({ gameData, onGameEnd, onBack }: any) => {
  const [game, setGame] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [myScore, setMyScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [loading, setLoading] = useState(true);
  const [answered, setAnswered] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    // Get current user ID from AsyncStorage
    const getCurrentUser = async () => {
      try {
        const userData = await AsyncStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          setCurrentUserId(user.id.toString());
        }
      } catch (error) {
      }
    };
    
    getCurrentUser();
    startGame();
  }, []);

  useEffect(() => {
    // Setup WebSocket connection
    if (gameData.gameId && currentUserId) {
      
      WebSocketService.subscribeToGame(gameData.gameId, (data: any) => {
        
        if (data.type === 'score_update' || data.type === 'bot_answered') {
          const isPlayer1 = data.player1_id?.toString() === currentUserId;
          
          if (isPlayer1) {
            setMyScore(parseInt(data.player1_score) || 0);
            setOpponentScore(parseInt(data.player2_score) || 0);
          } else {
            setMyScore(parseInt(data.player2_score) || 0);
            setOpponentScore(parseInt(data.player1_score) || 0);
          }
        }
        
        // Handle opponent's answer (for real-time sync)
        if (data.type === 'opponent_answered') {
          // Update opponent score in real-time
          if (data.opponent_score !== undefined) {
            setOpponentScore(parseInt(data.opponent_score) || 0);
          }
        }
      });
      
      // Cleanup function
      return () => {
        WebSocketService.unsubscribeFromGame(gameData.gameId);
      };
    }
  }, [gameData.gameId, currentUserId]);
  
  useEffect(() => {
    // Timer logic - continues even after answer is selected
    if (!loading) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Timer completed - move to next question
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(timer);
    }
  }, [loading, currentIndex]);

  const handleTimerComplete = () => {
    if (currentIndex >= 9) {
      // Last question - finish game
      finishGameNow();
    } else {
      // Move to next question
      moveToNext();
    }
  };
  
  // Handle back button press
  useEffect(() => {
    const backAction = () => {
      handleExitGame();
      return true; // Prevent default back action
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

    return () => backHandler.remove();
  }, []);

  const handleExitGame = () => {
    Alert.alert(
      'Exit Game',
      'Are you sure you want to exit the game? Your progress will be lost.',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: () => {
            // Cleanup WebSocket
            if (gameData.gameId) {
              WebSocketService.unsubscribeFromGame(gameData.gameId);
            }
            // Go back to previous screen
            onBack();
          },
        },
      ],
      { cancelable: false }
    );
  };

  const startGame = async () => {
    try {
      const result = await multiplayerApi.startGame(gameData.gameId);
      
      if (!result.questions || result.questions.length === 0) {
        Alert.alert('Game Error', 'No questions available for this game', [
          { text: 'Go Back', onPress: onBack }
        ]);
        setLoading(false);
        return;
      }
      
      setGame(result);
      
      const formattedQuestions = result.questions.map((gq: any) => ({
        id: gq.question.id,
        question: gq.question.question,
        options: gq.question.options.map((opt: any) => opt.option_text),
        correct: gq.question.correct_option
      }));
      setQuestions(formattedQuestions);
      setLoading(false);
    } catch (error: any) {
      Alert.alert('Connection Error', error.message || 'Failed to start the game. Please check your connection.', [
        { text: 'Retry', onPress: startGame },
        { text: 'Go Back', onPress: onBack }
      ]);
      setLoading(false);
    }
  };

  const handleOptionSelect = async (optionIndex: number) => {
    if (answered) return;
    
    // Check if current question exists
    if (!questions[currentIndex]) {
      return;
    }
    
    // Mark as answered but DON'T stop timer - let it complete
    setAnswered(true);
    setSelectedOption(optionIndex);
    
    // Check if correct
    const correctIndex = parseInt(questions[currentIndex].correct);
    const isCorrect = optionIndex === correctIndex;
    setIsCorrect(isCorrect);
    setShowResult(true);

    // Instantly update own score
    if (isCorrect) {
      setMyScore(prev => prev + 10);
    }

    try {
      const result = await multiplayerApi.submitAnswer(
        gameData.gameId,
        questions[currentIndex].id,
        optionIndex
      );

      if (result.error) {
        return;
      }

      if (result.game && currentUserId) {
        const isPlayer1 = result.game.player1_id.toString() === currentUserId;
        
        // Update scores based on player position
        const updatedMyScore = isPlayer1 ? parseInt(result.game.player1_score) || 0 : parseInt(result.game.player2_score) || 0;
        const updatedOpponentScore = isPlayer1 ? parseInt(result.game.player2_score) || 0 : parseInt(result.game.player1_score) || 0;
        
        setMyScore(updatedMyScore);
        setOpponentScore(updatedOpponentScore);
      }

      // DON'T move to next here - let timer complete
    } catch (error) {
    }
  };

  const finishGameNow = async (scoreData?: any) => {
    try {
      await multiplayerApi.finishGame(gameData.gameId);
      onGameEnd({
        myScore: scoreData?.myScore ?? myScore,
        opponentScore: scoreData?.opponentScore ?? opponentScore,
        winner: scoreData?.winner_id ?? null
      });
    } catch (error) {
      onGameEnd({ myScore, opponentScore, winner: null });
    }
  };

  const handleAutoSubmit = async () => {
    // This is called when timer runs out without answering
    if (!answered) {
      setAnswered(true);
      setShowResult(true);
      setIsCorrect(false);
    }
    // Timer will handle moving to next question
  };

  const moveToNext = () => {
    setCurrentIndex(prev => prev + 1);
    setSelectedOption(null);
    setAnswered(false);
    setShowResult(false);
    setTimeLeft(15);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#6A9C96" />
          <Text style={styles.loadingText}>Loading game...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>No questions available</Text>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentQuestion = questions[currentIndex];

  if (!currentQuestion) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#6A9C96" />
          <Text style={styles.loadingText}>Loading question...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.exitButton} onPress={handleExitGame}>
          <Text style={styles.exitIcon}>✕</Text>
        </TouchableOpacity>
        
        <View style={styles.playerCard}>
          <Text style={styles.playerName}>You</Text>
          <Text style={styles.score}>{myScore}</Text>
        </View>
        
        <View style={styles.timerContainer}>
          <Text style={styles.questionCount}>{currentIndex + 1}/10</Text>
          <Text style={styles.timer}>{timeLeft}s</Text>
        </View>

        <View style={styles.playerCard}>
          <Text style={styles.playerName}>{gameData.opponent.name}</Text>
          <Text style={styles.score}>{opponentScore}</Text>
        </View>
      </View>

      <View style={styles.progressBar}>
        <View style={[styles.progress, { width: `${((currentIndex + 1) / 10) * 100}%` }]} />
      </View>

      <View style={styles.questionContainer}>
        <Text style={styles.questionText}>{currentQuestion.question}</Text>
        
        <View style={styles.optionsContainer}>
          {currentQuestion.options.map((option: string, index: number) => {
            const correctIndex = parseInt(currentQuestion.correct);
            const isCorrectOption = index === correctIndex;
            const showCorrect = showResult && isCorrectOption;
            const showWrong = showResult && selectedOption === index && !isCorrect;
            
            return (
            <TouchableOpacity
              key={index}
              style={[
                styles.optionButton,
                showCorrect ? styles.optionCorrect :
                showWrong ? styles.optionWrong :
                selectedOption === index ? styles.optionSelected : styles.optionUnselected
              ]}
              onPress={() => handleOptionSelect(index)}
              disabled={answered}
            >
              <Text style={[
                styles.optionText,
                (showCorrect || showWrong || selectedOption === index) ? styles.optionTextSelected : styles.optionTextUnselected
              ]}>
                {String.fromCharCode(65 + index)}. {option}
              </Text>
              {showCorrect && (
                <View style={styles.checkIconWrapper}>
                  <Text style={styles.checkIcon}>✓</Text>
                </View>
              )}
              {showWrong && (
                <View style={styles.wrongIconWrapper}>
                  <Text style={styles.wrongIcon}>✗</Text>
                </View>
              )}
            </TouchableOpacity>
          )})}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF5EF' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 20, fontSize: 16, color: '#666' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, marginTop: 20 },
  exitButton: {
    position: 'absolute',
    top: 10,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF3366',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    elevation: 5,
  },
  exitIcon: {
    fontSize: 18,
    color: '#FFF',
    fontWeight: 'bold',
  },
  playerCard: { alignItems: 'center' },
  playerName: { fontSize: 14, color: '#666' },
  score: { fontSize: 24, fontWeight: 'bold', color: '#6A9C96', marginTop: 5 },
  timerContainer: { alignItems: 'center' },
  questionCount: { fontSize: 14, color: '#666' },
  timer: { fontSize: 32, fontWeight: 'bold', color: '#D8604C', marginTop: 5 },
  progressBar: { height: 4, backgroundColor: '#E0E0E0', marginHorizontal: 20 },
  progress: { height: 4, backgroundColor: '#6A9C96' },
  questionContainer: { flex: 1, padding: 20, marginTop: 20 },
  questionText: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 30 },
  optionsContainer: { width: '100%' },
  optionButton: { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 2, borderColor: '#E0E0E0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionUnselected: { backgroundColor: '#FFF', borderColor: '#E0E0E0' },
  optionSelected: { backgroundColor: '#6A9C96', borderColor: '#6A9C96' },
  optionCorrect: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  optionWrong: { backgroundColor: '#FF3366', borderColor: '#FF3366' },
  optionText: { fontSize: 16, flex: 1 },
  optionTextUnselected: { color: '#333' },
  optionTextSelected: { color: '#FFF', fontWeight: 'bold' },
  checkIconWrapper: { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 12, padding: 4 },
  checkIcon: { fontSize: 14, color: '#FFF', fontWeight: 'bold' },
  wrongIconWrapper: { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 12, padding: 4 },
  wrongIcon: { fontSize: 14, color: '#FFF', fontWeight: 'bold' },
  errorText: { fontSize: 18, color: '#D8604C', marginBottom: 20 },
  backButton: { backgroundColor: '#6A9C96', paddingVertical: 12, paddingHorizontal: 30, borderRadius: 25 },
  backButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});

export default MultiplayerGameScreen;
