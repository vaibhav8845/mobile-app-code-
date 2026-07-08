import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, ActivityIndicator, BackHandler, Alert, StatusBar, Platform, StatusBarStyle, ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { roomApi } from '../../services/quiz/roomApi';
import roomWebSocket from '../../services/quiz/roomWebSocket';
import RoundLeaderboardScreen from './RoundLeaderboardScreen';
import { useLang } from './LanguageContext';

const QUESTION_TIME = 10;

const RoomGameScreen = ({ room: initialRoom, onGameEnd, onBack }: {
  room: any;
  onGameEnd: (leaderboard: any[]) => void;
  onBack: () => void;
}) => {
  if (!initialRoom) return null;
  const [room] = useState(initialRoom);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);
  const [timerTick, setTimerTick] = useState(0);
  const timeLeftRef = useRef(QUESTION_TIME);
  const timerKeyRef = useRef(0);
  const setTime = (t: number) => { timeLeftRef.current = t; setTimeLeft(t); };
  const startTimer = (t: number) => { timeLeftRef.current = t; setTimeLeft(t); timerKeyRef.current += 1; setTimerTick(timerKeyRef.current); };
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<number | null>(null);
  const [showRoundLb, setShowRoundLb] = useState(false);
  const [allAnswered, setAllAnswered] = useState(false);
  const [hostId, setHostId] = useState(initialRoom?.host_user_id);
  const [disconnectedPlayers, setDisconnectedPlayers] = useState<Record<number, string>>({});
  const [notification, setNotification] = useState<string | null>(null);
  const [showLb, setShowLb] = useState(false);
  const timerRef = useRef<any>(null);
  const notifRef = useRef<any>(null);
  const userIdRef = useRef<number | null>(null);

  const { tr } = useLang();
  const isHost = userId !== null && userId === hostId;
  const isHostRef = useRef(false);
  useEffect(() => { isHostRef.current = isHost; }, [isHost]);
  const hostIdRef = useRef(hostId);
  useEffect(() => { hostIdRef.current = hostId; }, [hostId]);
  // Public rooms: everyone can trigger next question (no host)
  const getIsHost = () => room?.type === 'public' || (!!userIdRef.current && userIdRef.current === hostIdRef.current);

  const answeredRef = useRef(false);
  useEffect(() => { answeredRef.current = answered; }, [answered]);

  const showNotif = (msg: string) => {
    setNotification(msg);
    if (notifRef.current) clearTimeout(notifRef.current);
    notifRef.current = setTimeout(() => setNotification(null), 3000);
  };

  useEffect(() => {
    AsyncStorage.multiGet(['userId', 'user']).then(pairs => {
      const uid = pairs[0][1];
      const userData = pairs[1][1];
      let id: number | null = null;
      if (uid) {
        id = Number(uid);
      } else if (userData) {
        try { id = JSON.parse(userData).id; } catch (_) {}
      }
      if (id) {
        setUserId(id);
        userIdRef.current = id;
      }
    });
    // Save room code so app can rejoin if closed
    if (room?.code) AsyncStorage.setItem('activeRoomCode', room.code);
  }, []);

  // Load questions from room state
  useEffect(() => {
    if (!room?.code) return;
    let cancelled = false;

    const applyState = (state: any) => {
      if (cancelled) return;
      if (state?.leaderboard) setLeaderboard(state.leaderboard);
      if (state?.status === 'finished' || state?.finished) {
        onGameEnd({ leaderboard: state.leaderboard ?? [], winners: state.winners ?? [], is_tie: state.is_tie ?? false });
        return;
      }
      if (state?.questions?.length) {
        const formatted = state.questions.map((rq: any) => ({
          id: rq.question.id,
          question: rq.question.question,
          options: rq.question.options.map((o: any) => o.option_text),
          correct: rq.question.correct_option,
        }));
        setQuestions(formatted);
        setCurrentIndex(state.current_question_index ?? 0);
        if (state.my_answered) {
          setAnswered(true);
          setShowResult(true);
          setShowRoundLb(true);
          setTime(state.question_time_left ?? QUESTION_TIME);
        } else {
          startTimer(state.question_time_left ?? QUESTION_TIME);
        }
        setLoading(false);
        return true;
      }
      setLoading(false);
      return false;
    };

    const loadState = async () => {
      try {
        const state = await roomApi.state(room.code);
        if (applyState(state)) return;
        // No questions yet — poll
        const pollTimer = setInterval(async () => {
          if (cancelled) { clearInterval(pollTimer); return; }
          try {
            const s = await roomApi.state(room.code);
            if (applyState(s)) clearInterval(pollTimer);
          } catch (_) {}
        }, 2000);
        return () => clearInterval(pollTimer);
      } catch (_) {
        setLoading(false);
      }
    };

    loadState();
    return () => { cancelled = true; };
  }, [room?.code]);

  // WebSocket events
  useEffect(() => {
    if (!room?.code) return;
    
    roomWebSocket.connect(room.code, (event, data) => {
      if (event === 'room.updated') {
        const ev = data.event ?? data.type;
        
        if (data.leaderboard) setLeaderboard(data.leaderboard);
        if (ev === 'answer_submitted') {
          if (data.leaderboard) setLeaderboard(data.leaderboard);
        }
        if (data.all_answered || ev === 'all_answered') {
          setAllAnswered(true);
          if (data.leaderboard) setLeaderboard(data.leaderboard);
          setShowRoundLb(true);
          clearInterval(timerRef.current);
        }
        if (ev === 'question_started') {
          setCurrentIndex(data.question_index);
          setSelected(null);
          setAnswered(false);
          setShowResult(false);
          setAllAnswered(false);
          setShowRoundLb(false);
          startTimer(QUESTION_TIME);
          setLoading(false);
          if (data.question) {
            setQuestions(prev => {
              const updated = [...prev];
              updated[data.question_index] = {
                id: data.question.id,
                question: data.question.question,
                options: data.question.options?.map((o: any) => o.option_text) ?? [],
                correct: data.question.correct_option,
              };
              return updated;
            });
          }
        }
        if (ev === 'player_disconnected') {
          setDisconnectedPlayers(prev => ({ ...prev, [data.user_id]: data.user_id }));
          showNotif(`⚠️ ${tr.playerReconnecting} (${data.window ?? 20}s)`);
        }
        if (ev === 'player_reconnected') {
          setDisconnectedPlayers(prev => { const n = { ...prev }; delete n[data.user_id]; return n; });
          showNotif(`✅ ${tr.playerReconnected}`);
        }
        if (ev === 'player_removed') {
          setDisconnectedPlayers(prev => { const n = { ...prev }; delete n[data.user_id]; return n; });
          showNotif(`❌ ${tr.playerFailedReconnect}`);
        }
        if (ev === 'player_left') {
          showNotif(`👋 ${tr.playerLeftGame}`);
        }
        if (ev === 'host_changed') {
          setHostId(data.new_host_id);
          if (data.new_host_id === userIdRef.current) showNotif(`👑 ${tr.youAreHost}`);
          else showNotif(`👑 ${tr.hostChanged}`);
        }
        if (ev === 'game_finished' || data.type === 'game_finished') {
          AsyncStorage.removeItem('activeRoomCode');
          onGameEnd({ leaderboard: data.leaderboard ?? leaderboard, winners: data.winners ?? [], is_tie: data.is_tie ?? false });
        }
        if (ev === 'room_closed') {
          Alert.alert(tr.roomClosedTitle, data.message ?? tr.roomClosedMsg);
          onBack();
        }
      }
      if (event === 'question.started') {
        setCurrentIndex(data.question_index ?? 0);
        setSelected(null);
        setAnswered(false);
        setShowResult(false);
        setAllAnswered(false);
        setShowRoundLb(false);
        startTimer(QUESTION_TIME);
        setLoading(false);
        if (data.question) {
          setQuestions(prev => {
            const updated = [...prev];
            const idx = data.question_index ?? 0;
            updated[idx] = {
              id: data.question.id,
              question: data.question.question,
              options: data.question.options?.map((o: any) => o.option_text) ?? [],
              correct: data.question.correct_option,
            };
            return updated;
          });
        }
      }
      if (event === 'room.countdown') {
        // countdown handled in lobby, ignore here
      }
    });

    return () => roomWebSocket.disconnect();
  }, [room?.code]);

  // Timer — only restarts when timerTick changes (via startTimer)
  useEffect(() => {
    if (loading || questions.length === 0 || showRoundLb || timerTick === 0) return;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      timeLeftRef.current -= 1;
      setTimeLeft(timeLeftRef.current);
      if (timeLeftRef.current <= 0) {
        clearInterval(timerRef.current);
        handleTimerEnd();
      }
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timerTick, loading, questions.length, showRoundLb]);

  const handleTimerEnd = useCallback(() => {
    if (!answeredRef.current) {
      setAnswered(true);
      setShowResult(true);
      setIsCorrect(false);
    }
    setTimeout(() => setShowRoundLb(true), 1000);
  }, []);

  // Back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Alert.alert(tr.exitGame, tr.leaveGameConfirm, [
        { text: tr.stayBtn, style: 'cancel' },
        { text: tr.leaveRoom, style: 'destructive', onPress: () => onBack() },
      ]);
      return true;
    });
    return () => sub.remove();
  }, [room?.code]);

  const handleSelect = async (index: number) => {
    if (answered || !questions[currentIndex] || !room?.code) return;
    setAnswered(true);
    setSelected(index);
    const correct = parseInt(questions[currentIndex].correct);
    const correct_ = index === correct;
    setIsCorrect(correct_);
    setShowResult(true);

    // Instantly update own score in leaderboard
    if (correct_) {
      setLeaderboard(prev => prev.map(p =>
        p.user_id === (userId ?? userIdRef.current)
          ? { ...p, score: (p.score ?? 0) + 10 }
          : p
      ));
    }

    try {
      const res = await roomApi.answer(room.code, questions[currentIndex].id, index);
      if (res?.code === 'timer_expired') {
        showNotif(`⏰ ${tr.tooLate}`);
        return;
      }
      if (res.leaderboard) setLeaderboard(res.leaderboard);
      if (res.finished) {
        AsyncStorage.removeItem('activeRoomCode');
        onGameEnd({ leaderboard: res.leaderboard ?? leaderboard, winners: res.winners ?? [], is_tie: res.is_tie ?? false });
        return;
      }
      if (res.all_answered) {
        setAllAnswered(true);
        setShowRoundLb(true);
      }
    } catch (_) {}
  };

  const handleNextQuestion = async () => {
    if (!room?.code || !getIsHost()) return;
    try {
      const res = await roomApi.nextQuestion(room.code);
      if (res.finished) {
        AsyncStorage.removeItem('activeRoomCode');
        onGameEnd({ leaderboard: res.leaderboard ?? leaderboard, winners: res.winners ?? [], is_tie: res.is_tie ?? false });
      } else {
        setShowRoundLb(false);
        setSelected(null);
        setAnswered(false);
        setShowResult(false);
        setAllAnswered(false);
        if (res.question_index != null) setCurrentIndex(res.question_index);
        startTimer(QUESTION_TIME);
      }
    } catch (e) {}
  };

  // Poll for next question when stuck on round leaderboard (non-host)
  useEffect(() => {
    if (!showRoundLb || !room?.code || getIsHost()) return;
    const poll = setInterval(async () => {
      try {
        const state = await roomApi.state(room.code);
        if (!state || state.error) return;
        if (state.status === 'finished' || state.finished) {
          clearInterval(poll);
          AsyncStorage.removeItem('activeRoomCode');
          onGameEnd({ leaderboard: state.leaderboard ?? [], winners: state.winners ?? [], is_tie: state.is_tie ?? false });
          return;
        }
        const newIndex = state.current_question_index ?? 0;
        if (newIndex > currentIndex) {
          clearInterval(poll);
          if (state.questions?.length) {
            setQuestions(state.questions.map((rq: any) => ({
              id: rq.question.id,
              question: rq.question.question,
              options: rq.question.options.map((o: any) => o.option_text),
              correct: rq.question.correct_option,
            })));
          }
          setCurrentIndex(newIndex);
          setSelected(null);
          setAnswered(false);
          setShowResult(false);
          setAllAnswered(false);
          setShowRoundLb(false);
          startTimer(QUESTION_TIME);
        }
      } catch (_) {}
    }, 2000);
    return () => clearInterval(poll);
  }, [showRoundLb, room?.code, currentIndex]);

  // Show round leaderboard overlay
  if (showRoundLb && questions[currentIndex]) {
    const totalQ = questions.length || 10;
    return (
      <RoundLeaderboardScreen
        key={currentIndex}
        leaderboard={leaderboard}
        currentQuestion={currentIndex + 1}
        totalQuestions={totalQ}
        myUserId={userId ?? userIdRef.current ?? 0}
        isCorrect={isCorrect}
        isHost={getIsHost()}
        onNext={handleNextQuestion}
      />
    );
  }

  const currentQuestion = questions[currentIndex];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#6A9C96" />
          <Text style={styles.loadingText}>{tr.loadingGame}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentQuestion) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#6A9C96" />
          <Text style={styles.loadingText}>{tr.waitingFirstQuestion}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const myEntry = leaderboard.find(p => p.user_id === (userId ?? userIdRef.current));
  const totalQ = questions.length || 10;
  const timerPct = (timeLeft / QUESTION_TIME) * 100;
  const OPTION_LABELS = ['A', 'B', 'C', 'D'];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F2EFE8" translucent={false} />

      {/* Notification Toast */}
      {notification && (
        <View style={styles.notifBox}>
          <Text style={styles.notifText}>{notification}</Text>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() => {
          if (!room?.code) {
            onBack();
            return;
          }
          Alert.alert(tr.exitGame, tr.leaveGameConfirm, [
            { text: tr.stayBtn, style: 'cancel' },
            { text: tr.leaveRoom, style: 'destructive', onPress: () => onBack() },
          ]);
        }}>
          <Text style={styles.backArrow}>{'‹'}</Text>
        </TouchableOpacity>

        <View style={styles.pill}>
          <Text style={styles.pillText}>{tr.scoreLabel} {myEntry?.score ?? 0}</Text>
        </View>

        <View style={styles.pill}>
          <Text style={styles.pillText}>⏱ {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}</Text>
        </View>
      </View>

      {/* Segmented Progress Bar */}
      <View style={styles.segmentedProgressContainer}>
        {[...Array(totalQ)].map((_, idx) => (
          <View
            key={idx}
            style={[
              styles.segment,
              idx < currentIndex + 1 ? styles.segmentActive : styles.segmentInactive,
            ]}
          />
        ))}
      </View>

      {/* Main Card */}
      <View style={styles.cardContainer}>
        <View style={styles.card}>
          <Text style={styles.questionText}>
            {String(currentIndex + 1).padStart(2, '0')}. {currentQuestion.question}
          </Text>

          {/* Inner timer progress bar */}
          <View style={styles.innerProgressBarTrack}>
            <View style={[styles.innerProgressBarFill, {
              width: `${timerPct}%` as any,
              backgroundColor: timeLeft <= 5 ? '#D8604C' : timeLeft <= 10 ? '#FFA500' : '#718A8E',
            }]} />
          </View>

          {/* Options */}
          <View style={styles.optionsContainer}>
            {currentQuestion.options.map((opt: string, i: number) => {
              const correctIdx = parseInt(currentQuestion.correct);
              const isCorrectOpt = i === correctIdx;
              const isWrong = showResult && selected === i && !isCorrect;
              const isRight = showResult && isCorrectOpt;
              const isSelected = selected === i && !showResult;
              const activeStyle = isRight ? styles.optionCorrect : isWrong ? styles.optionWrong : isSelected ? styles.optionSelected : null;
              const isActive = !!(isRight || isWrong || isSelected);
              const showBorder = !isActive && i !== currentQuestion.options.length - 1;

              return (
                <TouchableOpacity
                  key={i}
                  activeOpacity={0.8}
                  onPress={() => handleSelect(i)}
                  disabled={answered}
                  style={[
                    styles.optionItem,
                    activeStyle,
                    showBorder && styles.optionBorder,
                  ]}
                >
                  <View style={styles.optionContent}>
                    <View style={[styles.optionBadge, isActive && styles.optionBadgeActive]}>
                      <Text style={[styles.optionBadgeText, isActive && styles.optionBadgeTextActive]}>
                        {OPTION_LABELS[i]}
                      </Text>
                    </View>
                    <Text style={[styles.optionText, isActive && styles.optionTextActive]}>
                      {opt}
                    </Text>
                  </View>
                  {isRight && <Text style={styles.checkIcon}>✓</Text>}
                  {isWrong && <Text style={styles.checkIcon}>✗</Text>}
                  {isSelected && <Text style={styles.checkIcon}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

      </View>

      {/* Live Scores */}
      {leaderboard.length > 0 && (() => {
        const all = [...leaderboard].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        const maxScore = Math.max(...all.map((p: any) => p.score ?? 0), 1);
        const MEDALS = ['🥇', '🥈', '🥉'];
        const AVATAR_COLORS = ['#375C53', '#D6892D', '#5B7FA6', '#8B5CF6', '#D8604C', '#72A383'];
        return (
          <View style={styles.lbBox}>
            <View style={styles.lbHeader}>
              <Text style={styles.lbTitle}>🏆 {tr.liveScores}</Text>
              <Text style={styles.lbCount}>{all.length} {tr.players}</Text>
            </View>
            <View style={styles.lbCard}>
              <ScrollView
                style={styles.lbScroll}
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
              >
                {all.map((item: any, index: number) => {
                  const isMe = item.user_id === (userId ?? userIdRef.current);
                  const pct = maxScore > 0 ? (item.score ?? 0) / maxScore : 0;
                  const initials = (item.name ?? '?').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
                  const isLast = index === all.length - 1;
                  return (
                    <View key={item.user_id} style={[styles.lbRow, isMe && styles.lbRowMe, isLast && { borderBottomWidth: 0 }]}>
                      <Text style={styles.lbMedal}>{MEDALS[index] ?? `#${index + 1}`}</Text>
                      <View style={[styles.lbAvatar, { backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }]}>
                        <Text style={styles.lbAvatarText}>{initials}</Text>
                      </View>
                      <View style={styles.lbInfo}>
                        <View style={styles.lbNameRow}>
                          <Text style={styles.lbName} numberOfLines={1}>{item.name?.split(' ')[0] ?? 'Player'}</Text>
                          {isMe && <View style={styles.youBadge}><Text style={styles.youBadgeText}>{tr.you}</Text></View>}
                        </View>
                        <View style={styles.lbBarTrack}>
                          <View style={[styles.lbBarFill, { width: `${pct * 100}%` as any, backgroundColor: isMe ? '#375C53' : '#B0C4BE' }]} />
                        </View>
                      </View>
                      <Text style={[styles.lbScore, isMe && styles.lbScoreMe]}>{item.score ?? 0}</Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        );
      })()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2EFE8', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 16, color: '#666', fontSize: 15 },

  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginTop: 16,
  },
  iconButton: {
    backgroundColor: '#E7E2D6', width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
  },
  backArrow: { fontSize: 28, color: '#555', lineHeight: 34, marginTop: -2 },
  pill: {
    backgroundColor: '#E7E2D6', paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 20, flexDirection: 'row', alignItems: 'center',
  },
  pillText: { fontSize: 14, color: '#333', fontWeight: '500' },

  // Segmented progress
  segmentedProgressContainer: {
    flexDirection: 'row', paddingHorizontal: 20, marginTop: 20,
    justifyContent: 'space-between',
  },
  segment: { height: 4, borderRadius: 2, flex: 1, marginHorizontal: 2 },
  segmentActive: { backgroundColor: '#72A383' },
  segmentInactive: { backgroundColor: '#D1CEC4' },

  // Card
  cardContainer: { paddingHorizontal: 20, marginTop: 20 },
  card: {
    backgroundColor: '#FAF8F3', borderRadius: 24, padding: 24, zIndex: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05, shadowRadius: 10, elevation: 3,
  },
  scrollContent: { paddingBottom: 24 },
  questionText: {
    fontSize: 22, fontWeight: '800', color: '#1C243B', lineHeight: 30,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', marginBottom: 16,
  },

  // Inner timer bar
  innerProgressBarTrack: {
    height: 8, backgroundColor: '#DEDEDE', borderRadius: 4, marginBottom: 20,
  },
  innerProgressBarFill: { height: '100%', borderRadius: 4 },

  // Options
  optionsContainer: {},
  optionItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 16, borderRadius: 20, marginBottom: 4,
  },
  optionBorder: {
    borderBottomWidth: 1, borderBottomColor: '#EBE5D6',
    borderRadius: 0,
  },
  optionSelected: {
    backgroundColor: '#375C53',
    shadowColor: '#375C53', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  optionCorrect: {
    backgroundColor: '#4CAF50',
    shadowColor: '#4CAF50', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  optionWrong: {
    backgroundColor: '#D8604C',
    shadowColor: '#D8604C', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  optionContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  optionBadge: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: '#EBE5D6',
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  optionBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  optionBadgeText: { fontSize: 14, fontWeight: '700', color: '#555' },
  optionBadgeTextActive: { color: '#FFF' },
  optionText: { fontSize: 15, color: '#2C3440', fontWeight: '500', flex: 1 },
  optionTextActive: { color: '#FFFFFF', fontWeight: '600' },
  checkIcon: { fontSize: 18, color: '#FFF', fontWeight: 'bold' },

  // Live Scores
  lbBox: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  lbHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  lbTitle: { fontSize: 14, color: '#1C243B', fontWeight: '700' },
  lbCount: { fontSize: 12, color: '#999', fontWeight: '500' },
  lbCard: {
    backgroundColor: '#FAF8F3', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
  },
  lbScroll: { maxHeight: 220 },
  lbRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F0EBE0',
  },
  lbRowMe: { backgroundColor: '#F0F7F5', marginHorizontal: -16, paddingHorizontal: 16, borderRadius: 12 },
  lbMedal: { fontSize: 16, width: 28, textAlign: 'center' },
  lbAvatar: {
    width: 32, height: 32, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', marginRight: 10,
  },
  lbAvatarText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  lbInfo: { flex: 1, marginRight: 10 },
  lbNameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  lbName: { fontSize: 13, fontWeight: '600', color: '#1C243B', marginRight: 6 },
  youBadge: { backgroundColor: '#375C53', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  youBadgeText: { fontSize: 9, fontWeight: '700', color: '#FFF', letterSpacing: 0.5 },
  lbBarTrack: { height: 4, backgroundColor: '#E5DFCD', borderRadius: 2, overflow: 'hidden' },
  lbBarFill: { height: 4, borderRadius: 2 },
  lbScore: { fontSize: 14, fontWeight: '700', color: '#888', minWidth: 36, textAlign: 'right' },
  lbScoreMe: { color: '#375C53' },

  // Toast
  notifBox: {
    position: 'absolute', top: 60, left: 20, right: 20, zIndex: 99,
    backgroundColor: '#1C243B', borderRadius: 12, padding: 12, alignItems: 'center',
  },
  notifText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
});

export default RoomGameScreen;
