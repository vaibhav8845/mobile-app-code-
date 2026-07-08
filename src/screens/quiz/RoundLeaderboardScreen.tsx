import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, Animated, StatusBar, Platform,
} from 'react-native';
import { useLang } from './LanguageContext';

const MEDAL = ['🥇', '🥈', '🥉'];

interface Player {
  user_id: number;
  name: string;
  score: number;
  is_correct?: boolean;
}

const RoundLeaderboardScreen = ({
  leaderboard,
  currentQuestion,
  totalQuestions,
  myUserId,
  isCorrect,
  onNext,
  isHost,
  autoNextSeconds = 5,
}: {
  leaderboard: Player[];
  currentQuestion: number;
  totalQuestions: number;
  myUserId: number;
  isCorrect: boolean;
  onNext: () => void;
  isHost: boolean;
  autoNextSeconds?: number;
}) => {
  const { tr } = useLang();
  const [countdown, setCountdown] = React.useState(autoNextSeconds);
  const slideAnim = useRef(new Animated.Value(60)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const isHostRef = useRef(isHost);
  const onNextRef = useRef(onNext);
  useEffect(() => { isHostRef.current = isHost; }, [isHost]);
  useEffect(() => { onNextRef.current = onNext; }, [onNext]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          if (isHostRef.current) onNextRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const sorted = [...leaderboard].sort((a, b) => b.score - a.score);
  const myRank = sorted.findIndex(p => p.user_id === myUserId) + 1;

  const renderPlayer = ({ item, index }: { item: Player; index: number }) => {
    const isMe = item.user_id === myUserId;
    return (
      <Animated.View style={{ transform: [{ translateY: slideAnim }], opacity: opacityAnim }}>
        <View style={[styles.row, isMe && styles.rowMe]}>
          <Text style={styles.rank}>{MEDAL[index] ?? `#${index + 1}`}</Text>
          <View style={styles.nameBox}>
            <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
            {isMe && <Text style={styles.youTag}>{tr.youTag}</Text>}
          </View>
          <Text style={styles.score}>{item.score} pts</Text>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F2EFE8" translucent={false} />

      <View style={[styles.resultBanner, isCorrect ? styles.correctBanner : styles.wrongBanner]}>
        <Text style={styles.resultEmoji}>{isCorrect ? '✅' : '❌'}</Text>
        <Text style={styles.resultText}>{isCorrect ? tr.correctAnswer : tr.wrongAnswer}</Text>
        <Text style={styles.rankText}>{tr.yourRank}{myRank}</Text>
      </View>

      <View style={styles.progressRow}>
        <Text style={styles.progressText}>{tr.questionOf.replace('{current}', String(currentQuestion)).replace('{total}', String(totalQuestions))}</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(currentQuestion / totalQuestions) * 100}%` }]} />
        </View>
      </View>

      <Text style={styles.lbTitle}>{tr.leaderboardTitle2}</Text>

      <FlatList
        data={sorted}
        keyExtractor={item => item.user_id?.toString()}
        renderItem={renderPlayer}
        style={styles.list}
        contentContainerStyle={{ paddingBottom: 16 }}
      />

      <View style={styles.waitBox}>
        <Text style={styles.waitText}>
          {tr.nextQuestionIn.replace('{n}', String(countdown))}
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2EFE8', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  resultBanner: {
    margin: 16, borderRadius: 16, padding: 20,
    alignItems: 'center', elevation: 4,
  },
  correctBanner: { backgroundColor: '#4CAF50' },
  wrongBanner: { backgroundColor: '#D8604C' },
  resultEmoji: { fontSize: 40, marginBottom: 6 },
  resultText: { fontSize: 22, fontWeight: 'bold', color: '#FFF', marginBottom: 4 },
  rankText: { fontSize: 15, color: 'rgba(255,255,255,0.85)' },
  progressRow: { paddingHorizontal: 16, marginBottom: 12 },
  progressText: { fontSize: 13, color: '#888', marginBottom: 6 },
  progressBar: { height: 6, backgroundColor: '#E0E0E0', borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: '#6A9C96', borderRadius: 3 },
  lbTitle: { fontSize: 16, fontWeight: 'bold', color: '#0D1F2D', paddingHorizontal: 16, marginBottom: 8 },
  list: { flex: 1, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFF', borderRadius: 12, padding: 14,
    marginBottom: 8, elevation: 1, borderWidth: 1, borderColor: '#F0F0F0',
  },
  rowMe: { borderColor: '#6A9C96', backgroundColor: '#EEF6F5' },
  rank: { fontSize: 22, width: 40 },
  nameBox: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '600', color: '#0D1F2D', maxWidth: 160 },
  youTag: {
    marginLeft: 8, backgroundColor: '#6A9C96', color: '#FFF',
    fontSize: 11, paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 6, fontWeight: 'bold',
  },
  score: { fontSize: 16, fontWeight: 'bold', color: '#6A9C96' },
  waitBox: {
    margin: 16, backgroundColor: '#F0F0F0', borderRadius: 14,
    padding: 16, alignItems: 'center',
  },
  waitText: { color: '#666', fontSize: 15 },
});

export default RoundLeaderboardScreen;
