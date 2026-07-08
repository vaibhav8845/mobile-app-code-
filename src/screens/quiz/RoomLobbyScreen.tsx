import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, Share, Alert, ActivityIndicator, Platform, StatusBar, Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { roomApi } from '../../services/quiz/roomApi';
import roomWebSocket from '../../services/quiz/roomWebSocket';
import { useLang } from './LanguageContext';

const RoomLobbyScreen = ({ room: initialRoom, onGameStart, onBack }: {
  room: any;
  onGameStart: (room: any) => void;
  onBack: () => void;
}) => {
  const { tr } = useLang();
  const [room, setRoom] = useState(initialRoom);
  const [userId, setUserId] = useState<number | null>(null);
  const userIdRef = useRef<number | null>(null);
  const roomRef = useRef(room);
  const [starting, setStarting] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [waitTimer, setWaitTimer] = useState(20);
  const [waitDone, setWaitDone] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const notifRef = useRef<any>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const gameStartedRef = useRef(false);

  useEffect(() => {
    if (!initialRoom) console.warn('RoomLobbyScreen: initialRoom is null');
  }, [initialRoom]);

  if (!initialRoom) return null;

  useEffect(() => { roomRef.current = room; }, [room]);

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    pulseAnim.setValue(1.4);
    Animated.spring(pulseAnim, { toValue: 1, useNativeDriver: true, friction: 4 }).start();
  }, [countdown, pulseAnim]);

  const showNotif = (msg: string) => {
    setNotification(msg);
    if (notifRef.current) clearTimeout(notifRef.current);
    notifRef.current = setTimeout(() => setNotification(null), 3000);
  };

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const t = setTimeout(() => {
      setCountdown(prev => {
        if (prev === null) return null;
        if (prev <= 1) {
          if (!gameStartedRef.current) {
            gameStartedRef.current = true;
            onGameStart(roomRef.current);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [countdown, onGameStart]);

  useEffect(() => {
    AsyncStorage.getItem('userId').then(id => {
      if (id) { setUserId(Number(id)); userIdRef.current = Number(id); }
    });
  }, []);

  useEffect(() => {
    if (!room) return;
    if (room.type !== 'public') return;
    if (waitDone) return;
    const t = setInterval(() => {
      setWaitTimer(prev => {
        if (prev <= 1) { clearInterval(t); setWaitDone(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [room?.type, waitDone]);

  const refreshState = useCallback(async () => {
    if (!room?.code || gameStartedRef.current) return;
    try {
      const state = await roomApi.state(room.code);
      if (state && !state.error) {
        setRoom((prev: any) => ({ ...prev, ...state }));
        if (state.status === 'countdown' && countdown === null) {
          setCountdown(state.countdown_seconds ?? 5);
          setWaitDone(true);
        }
        if (state.status === 'active' || state.status === 'playing') {
          gameStartedRef.current = true;
          onGameStart(state);
        }
      }
    } catch (_) {}
  }, [room?.code, onGameStart, countdown]);

  useEffect(() => {
    if (!room?.code) return;
    refreshState();
    roomWebSocket.connect(room.code, (event, data) => {
      if (gameStartedRef.current) return;
      if (event === 'room.updated') {
        const ev = data.event ?? data.type;
        if (['room_closed', 'room_cancelled', 'host_left'].includes(ev) || data.status === 'closed' || data.status === 'cancelled') {
          Alert.alert(tr.roomClosedTitle, data.message ?? tr.hostLeftMsg);
          onBack();
          return;
        }
        if (['player_joined', 'player_left', 'player_removed', 'bots_added'].includes(ev)) {
          setRoom((prev: any) => ({
            ...prev,
            players: data.players ?? prev.players,
            player_count: data.player_count ?? prev.player_count,
          }));
        }
        if (ev === 'host_changed') {
          setRoom((prev: any) => ({ ...prev, host_user_id: data.new_host_id }));
          if (data.new_host_id === userIdRef.current) showNotif(`👑 ${tr.youAreHost}`);
        }
        if (ev === 'player_left') {
          setRoom((prev: any) => ({
            ...prev,
            players: data.players ?? prev.players,
            player_count: data.player_count ?? prev.player_count,
          }));
          showNotif(`👋 ${tr.playerLeftRoom}`);
        }
        if (ev === 'player_disconnected') showNotif(`⚠️ ${tr.playerReconnecting} (${data.window ?? 20}s)`);
        if (ev === 'player_reconnected') showNotif(`✅ ${tr.playerReconnected}`);
        if (ev === 'player_removed') { showNotif(`❌ ${tr.playerRemoved}`); refreshState(); }
        if (ev === 'countdown_started' || ev === 'CountdownStarted') {
          setCountdown(data.seconds ?? data.countdown ?? data.seconds_left ?? 5);
          setWaitDone(true);
        }
        if (['game_started', 'game_starting', 'GameStarted', 'game.started'].includes(ev) || data.status === 'active' || data.status === 'playing') {
          gameStartedRef.current = true;
          onGameStart(data.room ?? roomRef.current);
        }
        if (ev === 'room_closed') {
          Alert.alert(tr.roomClosedTitle, data.message ?? tr.hostLeftMsg);
          onBack();
        }
      }
      if (event === 'countdown_started' || event === 'room.countdown_started') {
        setCountdown(data.seconds ?? data.countdown ?? data.seconds_left ?? 5);
        setWaitDone(true);
      }
      if (event === 'room.countdown') {
        setCountdown(data.seconds_left);
        if (data.seconds_left === 0) { gameStartedRef.current = true; onGameStart(roomRef.current); }
      }
      if (event === 'question.started') {
        gameStartedRef.current = true;
        onGameStart({ ...roomRef.current, firstQuestion: data });
      }
    });
    const poll = setInterval(async () => {
      if (gameStartedRef.current) return;
      try {
        const state = await roomApi.state(room.code);
        if (!state || state.error) return;
        if (state.status === 'closed' || state.status === 'cancelled') {
          clearInterval(poll);
          Alert.alert(tr.roomClosedTitle, tr.roomUnavailable);
          onBack();
          return;
        }
        setRoom((prev: any) => ({ ...prev, ...state }));
        if (state.status === 'countdown' && countdown === null) {
          setCountdown(state.countdown_seconds ?? 5);
          setWaitDone(true);
        }
        if (state.status === 'active' || state.status === 'playing') {
          gameStartedRef.current = true;
          onGameStart(state);
        }
      } catch (_) {}
    }, 2000);
    return () => clearInterval(poll);
  }, [room?.code, refreshState, onGameStart, onBack]);

  const handleStart = async () => {
    if (!room?.code) return;
    setStarting(true);
    try {
      const res = await roomApi.start(room.code);
      if (res.error) throw new Error(res.error);
    } catch (e: any) {
      Alert.alert('Cannot Start', e.message || 'Failed to start game');
    } finally {
      setStarting(false);
    }
  };

  const handleLeave = () => {
    Alert.alert(tr.leaveRoom, tr.leaveRoomConfirm, [
      { text: tr.cancel, style: 'cancel' },
      {
        text: tr.leaveRoom,
        style: 'destructive',
        onPress: async () => {
          if (room?.code) await roomApi.leave(room.code);
          onBack();
        },
      },
    ]);
  };

  const handleShare = () => {
    if (!room?.code) return;
    Share.share({
      message: `Join my Quiz Room! 🎮\n\nRoom Code: ${room.code}\n\nhttps://adminquiz.interviewaxis.com/join/${room.code}`,
      title: 'Quiz Room Invite',
    });
  };

  if (!room) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#375C53" />
          <Text style={styles.loadingText}>{tr.loadingRoom}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isPublic = room.type === 'public';
  const activePlayers = (room.players ?? []).filter(
    (p: any) => p.status !== 'left' && p.status !== 'removed'
  );
  const isHost = !isPublic && userId === room.host_user_id;
  const minNeeded = isPublic ? (room.min_players ?? 2) : 1;
  const canStart = isHost && activePlayers.length >= minNeeded;

  const AVATAR_COLORS = ['#375C53', '#D6892D', '#5B7FA6', '#8B5CF6', '#D8604C'];
  const waitBarWidth = (waitTimer / 20) * 100;

  const renderPlayer = ({ item, index }: { item: any; index: number }) => (
    <View style={styles.playerRow}>
      <View style={styles.playerLeft}>
        <View style={[styles.avatar, { backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }]}>
          <Text style={styles.avatarText}>{item.name?.[0]?.toUpperCase() ?? '?'}</Text>
        </View>
        <View>
          <Text style={styles.playerName}>
            {item.name}
            {!isPublic && item.user_id === room.host_user_id ? ' 👑' : ''}
            {item.user_id === userId ? ` ${tr.youSuffix}` : ''}
          </Text>
          <View style={styles.statusPill}>
            <View style={[styles.statusDot, {
              backgroundColor: item.status === 'waiting' ? '#F5A623' : item.status === 'ready' ? '#4CAF50' : '#6A9C96',
            }]} />
            <Text style={styles.playerStatus}>{item.status}</Text>
          </View>
        </View>
      </View>
      <Text style={styles.playerScore}>{item.score ?? 0} {tr.ptsSuffix}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" />

      {notification && (
        <View style={styles.notifBox}>
          <Text style={styles.notifText}>{notification}</Text>
        </View>
      )}

      <View style={styles.header}>
        <TouchableOpacity style={styles.leaveBtn} onPress={handleLeave}>
          <Text style={styles.leaveText}>{tr.leaveRoom}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{tr.roomLobbyTitle}</Text>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <Text style={styles.shareText}>{tr.shareBtn} 📤</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.codeCard}>
        <Text style={styles.codeLabel}>{tr.roomCodeLabel}</Text>
        <Text style={styles.codeText}>{room.code}</Text>
        <View style={styles.codeMetaRow}>
          <Text style={styles.codeMeta}>
            {room.type === 'private' ? `🔒 ${tr.privateRoomLabel}` : `🌐 ${tr.publicRoomLabel}`}
          </Text>
          <Text style={[styles.codeMeta, { marginHorizontal: 8 }]}>·</Text>
          <Text style={styles.codeMeta}>{activePlayers.length}/{room.max_players ?? 10} {tr.playersLabel}</Text>
        </View>
      </View>

      <Text style={styles.sectionLabel}>{tr.playersLabel}</Text>
      <FlatList
        data={activePlayers}
        keyExtractor={(item) => item.user_id?.toString()}
        renderItem={renderPlayer}
        style={styles.list}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12 }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <ActivityIndicator color="#375C53" />
            <Text style={styles.emptyText}>{tr.waitingForPlayers}</Text>
          </View>
        }
      />

      {room.type === 'public' && !waitDone && countdown === null && (
        <View style={styles.waitBox}>
          <View style={styles.waitRow}>
            <Text style={styles.waitLabel}>⏳ {tr.autoStartIn}</Text>
            <Text style={styles.waitSec}>{waitTimer}s</Text>
          </View>
          <View style={styles.waitBarBg}>
            <View style={[styles.waitBarFill, { width: `${waitBarWidth}%` }]} />
          </View>
          <Text style={styles.waitHint}>
            {tr.startsWhenPlayers.replace('{min}', String(room.min_players ?? 2))}
          </Text>
        </View>
      )}

      {countdown !== null && countdown > 0 && (
        <View style={styles.countdownBox}>
          <Text style={styles.countdownLabel}>{tr.gameStartingIn}</Text>
          <Animated.Text style={[styles.countdownNumber, { transform: [{ scale: pulseAnim }] }]}>
            {countdown}
          </Animated.Text>
        </View>
      )}

      {isPublic ? (
        <View style={styles.waitingBox}>
          <ActivityIndicator color="#375C53" size="small" />
          <Text style={styles.waitingText}>⏳ {tr.waitingForPlayersToJoin}</Text>
        </View>
      ) : isHost ? (
        <TouchableOpacity
          style={[styles.startBtn, !canStart && styles.startBtnDisabled]}
          onPress={handleStart}
          disabled={!canStart || starting}
          activeOpacity={0.85}
        >
          {starting ? <ActivityIndicator color="#FFF" /> : (
            <Text style={styles.startBtnText}>
              {canStart
                ? `🚀 ${tr.startGame}`
                : tr.needMorePlayers.replace('{n}', String(minNeeded - activePlayers.length))}
            </Text>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.waitingBox}>
          <ActivityIndicator color="#375C53" size="small" />
          <Text style={styles.waitingText}>{tr.waitingForHost}</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: '#F5F2EA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 16, fontSize: 16, color: '#666', fontWeight: '600' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: '#EAE6DC',
  },
  headerTitle: {
    fontSize: 17, fontWeight: '800', color: '#1C243B',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  leaveBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#FCECEC', borderRadius: 20 },
  leaveText: { color: '#D8604C', fontSize: 13, fontWeight: '700' },
  shareBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#E8F1EC', borderRadius: 20 },
  shareText: { color: '#375C53', fontSize: 13, fontWeight: '700' },
  codeCard: {
    alignItems: 'center', backgroundColor: '#375C53',
    marginHorizontal: 20, marginTop: 20, borderRadius: 24, padding: 24,
    shadowColor: '#375C53', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25, shadowRadius: 12, elevation: 8,
  },
  codeLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 },
  codeText: { color: '#FFF', fontSize: 42, fontWeight: '800', letterSpacing: 10 },
  codeMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  codeMeta: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' },
  sectionLabel: {
    fontSize: 13, fontWeight: '700', color: '#888', textTransform: 'uppercase',
    letterSpacing: 1, paddingHorizontal: 20, marginTop: 20, marginBottom: 10,
  },
  list: { flex: 1 },
  playerRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#FFF', borderRadius: 16, padding: 14, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  playerLeft: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  playerName: { fontSize: 15, fontWeight: '700', color: '#1C243B' },
  statusPill: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  playerStatus: { fontSize: 12, color: '#888', textTransform: 'capitalize', fontWeight: '500' },
  playerScore: { fontSize: 15, fontWeight: '800', color: '#375C53' },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#999', marginTop: 12, fontSize: 15, fontWeight: '500' },
  waitBox: {
    marginHorizontal: 20, marginBottom: 8, backgroundColor: '#FFF',
    borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#EAE6DC',
  },
  waitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  waitLabel: { fontSize: 14, color: '#666', fontWeight: '600' },
  waitSec: { fontSize: 22, fontWeight: '800', color: '#D8604C' },
  waitBarBg: { height: 6, backgroundColor: '#EAE6DC', borderRadius: 3, overflow: 'hidden', marginBottom: 6 },
  waitBarFill: { height: 6, backgroundColor: '#375C53', borderRadius: 3 },
  waitHint: { fontSize: 11, color: '#999', textAlign: 'center' },
  countdownBox: {
    marginHorizontal: 20, marginBottom: 8, backgroundColor: '#1C243B',
    borderRadius: 20, padding: 20, alignItems: 'center',
  },
  countdownLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },
  countdownNumber: { color: '#FDE18B', fontSize: 52, fontWeight: '800' },
  startBtn: {
    margin: 20, backgroundColor: '#375C53', borderRadius: 20, padding: 18, alignItems: 'center',
    shadowColor: '#375C53', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 6,
  },
  startBtnDisabled: { backgroundColor: '#B0C9C6', shadowOpacity: 0, elevation: 0 },
  startBtnText: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  waitingBox: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    margin: 20, padding: 18, backgroundColor: '#FFF', borderRadius: 20,
    borderWidth: 1, borderColor: '#EAE6DC',
  },
  waitingText: { color: '#666', fontSize: 15, marginLeft: 10, fontWeight: '600' },
  notifBox: {
    position: 'absolute', top: 70, left: 20, right: 20, zIndex: 99,
    backgroundColor: '#1C243B', borderRadius: 14, padding: 14, alignItems: 'center',
  },
  notifText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
});

export default RoomLobbyScreen;
