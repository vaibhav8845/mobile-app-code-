import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, Animated, Dimensions, StatusBar, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLang } from './LanguageContext';

const { width: SW, height: SH } = Dimensions.get('window');
const CONFETTI_COLORS = ['#6A9C96', '#FFD700', '#FF6B6B', '#4CAF50', '#9C6A9C', '#FF9800'];
const CONFETTI_COUNT = 18;

const ConfettiPiece = ({ delay, color }: { delay: number; color: string }) => {
  const y = useRef(new Animated.Value(-20)).current;
  const x = useRef(new Animated.Value(Math.random() * SW)).current;
  const rot = useRef(new Animated.Value(0)).current;
  const op = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(y, { toValue: SH * 0.55, duration: 2200, useNativeDriver: true }),
          Animated.timing(rot, { toValue: 1, duration: 2200, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(op, { toValue: 1, duration: 1600, useNativeDriver: true }),
            Animated.timing(op, { toValue: 0, duration: 600, useNativeDriver: true }),
          ]),
        ]),
        Animated.parallel([
          Animated.timing(y, { toValue: -20, duration: 0, useNativeDriver: true }),
          Animated.timing(op, { toValue: 1, duration: 0, useNativeDriver: true }),
          Animated.timing(rot, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  const rotate = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] });
  const startX = Math.random() * SW;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: startX,
        width: 10,
        height: 10,
        borderRadius: 2,
        backgroundColor: color,
        opacity: op,
        transform: [{ translateY: y }, { rotate }],
      }}
    />
  );
};

const Confetti = () => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {Array.from({ length: CONFETTI_COUNT }).map((_, i) => (
      <ConfettiPiece
        key={i}
        delay={i * 120}
        color={CONFETTI_COLORS[i % CONFETTI_COLORS.length]}
      />
    ))}
  </View>
);

const MEDAL = ['🥇', '🥈', '🥉'];

const FinalResultScreen = ({ leaderboard, onHome, onPlayAgain, winners, isTie }: {
  leaderboard: any[];
  onHome: () => void;
  onPlayAgain: () => void;
  winners?: any[];
  isTie?: boolean;
}) => {
  const [userId, setUserId] = React.useState<number | null>(null);
  const { tr } = useLang();
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem('userId').then(id => id && setUserId(Number(id)));
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 7 }).start();
  }, []);

  const sorted = [...leaderboard].sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  const myEntry = sorted.find(p => p.user_id === userId);
  const myRank = sorted.findIndex(p => p.user_id === userId) + 1;
  const isWinner = myEntry?.user_id === winner?.user_id;
  const amITied = isTie && winners?.some(w => w.user_id === userId);

  const bannerEmoji = amITied ? '🤝' : isWinner ? '🏆' : '🎮';
  const bannerLabel = isTie
    ? `It's a Tie! ${winners?.length} Winners`
    : isWinner ? tr.youWon : tr.xWon.replace('{name}', winner?.name ?? '');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F2EFE8" translucent={false} />
      <Confetti />
      {/* Winner banner */}
      <Animated.View style={[styles.winnerBanner, { transform: [{ scale: scaleAnim }] }]}>
        <Text style={styles.winnerEmoji}>{bannerEmoji}</Text>
        <Text style={styles.winnerLabel}>{bannerLabel}</Text>
        <Text style={styles.winnerScore}>{winner?.score} pts</Text>
        {isTie && (
          <Text style={styles.tieSubtext}>{tr.multipleWinnersEqual}</Text>
        )}
      </Animated.View>

      {/* My result */}
      {myEntry && !isWinner && (
        <View style={styles.myResult}>
          <Text style={styles.myRankText}>{tr.yourRank}{myRank}</Text>
          <Text style={styles.myScoreText}>{myEntry.score} pts</Text>
        </View>
      )}

      {/* Leaderboard */}
      <Text style={styles.lbHeader}>{tr.finalLeaderboardTitle}</Text>
      {/* Table header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.thCell, { width: 48 }]}>{tr.rankHeader}</Text>
        <Text style={[styles.thCell, { flex: 1 }]}>{tr.playerHeader}</Text>
        <Text style={[styles.thCell, { width: 64, textAlign: 'right' }]}>{tr.scoreHeader}</Text>
      </View>
      <FlatList
        data={sorted}
        keyExtractor={item => item.user_id?.toString()}
        style={styles.list}
        renderItem={({ item, index }) => (
          <View style={[styles.row, item.user_id === userId && styles.rowMe]}>
            <Text style={styles.rank}>{MEDAL[index] ?? `#${index + 1}`}</Text>
            <View style={styles.nameBox}>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              {item.user_id === userId && <Text style={styles.youTag}>{tr.youTag}</Text>}
            </View>
            <Text style={styles.score}>{item.score}</Text>
          </View>
        )}
      />

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.playAgainBtn} onPress={onPlayAgain}>
          <Text style={styles.playAgainText}>{tr.playAgainBtn}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.homeBtn} onPress={onHome}>
          <Text style={styles.homeText}>{tr.homeBtn}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2EFE8', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  winnerBanner: {
    alignItems: 'center', backgroundColor: '#6A9C96',
    margin: 20, borderRadius: 20, padding: 24,
    elevation: 6, shadowColor: '#6A9C96', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8,
  },
  winnerEmoji: { fontSize: 56, marginBottom: 8 },
  winnerLabel: { fontSize: 26, fontWeight: 'bold', color: '#FFF', marginBottom: 4 },
  tieSubtext: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 4 },
  winnerScore: { fontSize: 18, color: 'rgba(255,255,255,0.85)' },
  myResult: {
    flexDirection: 'row', justifyContent: 'space-between',
    marginHorizontal: 20, backgroundColor: '#EEF6F5',
    borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 2, borderColor: '#6A9C96',
  },
  myRankText: { fontSize: 16, fontWeight: 'bold', color: '#0D1F2D' },
  myScoreText: { fontSize: 16, fontWeight: 'bold', color: '#6A9C96' },
  lbHeader: { fontSize: 16, fontWeight: 'bold', color: '#0D1F2D', paddingHorizontal: 20, marginBottom: 4 },
  tableHeader: {
    flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 6,
    borderBottomWidth: 1, borderColor: '#E0E0E0', marginBottom: 4,
  },
  thCell: { fontSize: 12, fontWeight: '700', color: '#888', textTransform: 'uppercase' },
  list: { flex: 1, paddingHorizontal: 20 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFF', borderRadius: 12, padding: 14,
    marginBottom: 8, elevation: 1, borderWidth: 1, borderColor: '#F0F0F0',
  },
  rowMe: { borderColor: '#6A9C96', backgroundColor: '#EEF6F5' },
  rank: { fontSize: 22, width: 40 },
  nameBox: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '600', color: '#0D1F2D' },
  youTag: {
    marginLeft: 8, backgroundColor: '#6A9C96', color: '#FFF',
    fontSize: 11, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, fontWeight: 'bold',
  },
  score: { fontSize: 16, fontWeight: 'bold', color: '#6A9C96' },
  actions: { flexDirection: 'row', padding: 20, gap: 12 },
  playAgainBtn: {
    flex: 1, backgroundColor: '#6A9C96', borderRadius: 14,
    padding: 16, alignItems: 'center', elevation: 3,
  },
  playAgainText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  homeBtn: {
    flex: 1, backgroundColor: '#FFF', borderRadius: 14,
    padding: 16, alignItems: 'center', borderWidth: 2, borderColor: '#6A9C96',
  },
  homeText: { color: '#6A9C96', fontSize: 16, fontWeight: 'bold' },
});

export default FinalResultScreen;
