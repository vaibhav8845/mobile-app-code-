import React, { useState, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, SafeAreaView,
  ScrollView, Platform, StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE, WS_URL } from '../../services/quiz/config';

const RealTimeDebugger = () => {
  const [logs, setLogs] = useState<{ msg: string; type: 'info' | 'ok' | 'err' | 'warn' | 'data' }[]>([]);
  const [wsStatus, setWsStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const wsRef = useRef<WebSocket | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const log = (msg: string, type: 'info' | 'ok' | 'err' | 'warn' | 'data' = 'info') => {
    const ts = new Date().toLocaleTimeString('en', { hour12: false });
    setLogs(prev => [...prev.slice(-100), { msg: `[${ts}] ${msg}`, type }]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  };

  const getToken = async () => {
    const token = await AsyncStorage.getItem('token');
    if (!token) { log('❌ No token found — please login first', 'err'); return null; }
    return token;
  };

  // ── API Tests ──────────────────────────────────────────────────────────────

  const testAuth = async () => {
    log('── Testing Auth ──', 'info');
    const token = await AsyncStorage.getItem('token');
    const userId = await AsyncStorage.getItem('userId');
    const user = await AsyncStorage.getItem('user');
    log(`Token: ${token ? token.slice(0, 20) + '...' : 'MISSING'}`, token ? 'ok' : 'err');
    log(`UserId: ${userId ?? 'MISSING'}`, userId ? 'ok' : 'err');
    try {
      const u = user ? JSON.parse(user) : null;
      log(`User: ${u ? `${u.name} (id:${u.id})` : 'MISSING'}`, u ? 'ok' : 'err');
    } catch { log('User: invalid JSON', 'err'); }
  };

  const testRoomJoinPublic = async () => {
    log('── Test: Join Public Room ──', 'info');
    const token = await getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/room/join-public`, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ category: 'JavaScript', quiz_type: 'technical' }),
      });
      const json = await res.json();
      log(`Status: ${res.status}`, res.ok ? 'ok' : 'err');
      log(`Response: ${JSON.stringify(json, null, 2)}`, 'data');
      if (json.code) log(`✅ Room code: ${json.code} | Players: ${json.players?.length ?? 0} | Status: ${json.status}`, 'ok');
      if (json.error) log(`❌ Error: ${json.error}`, 'err');
    } catch (e: any) {
      log(`❌ Network error: ${e.message}`, 'err');
    }
  };

  const testRoomState = async () => {
    log('── Test: Room State ──', 'info');
    const token = await getToken();
    if (!token) return;
    // First join to get a code
    try {
      const joinRes = await fetch(`${API_BASE}/room/join-public`, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ category: 'JavaScript', quiz_type: 'technical' }),
      });
      const joinJson = await joinRes.json();
      const code = joinJson.code ?? joinJson.room?.code;
      if (!code) { log(`❌ No room code from join: ${JSON.stringify(joinJson)}`, 'err'); return; }
      log(`Got room code: ${code}`, 'ok');

      const stateRes = await fetch(`${API_BASE}/room/${code}/state`, {
        headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${token}` },
      });
      const stateJson = await stateRes.json();
      log(`State status: ${stateRes.status}`, stateRes.ok ? 'ok' : 'err');
      log(`State: ${JSON.stringify(stateJson, null, 2)}`, 'data');
      log(`Players: ${stateJson.players?.length ?? 0} | Status: ${stateJson.status} | Questions: ${stateJson.questions?.length ?? 0}`, 'ok');
    } catch (e: any) {
      log(`❌ ${e.message}`, 'err');
    }
  };

  const testRoomStart = async () => {
    log('── Test: Create Private + Start ──', 'info');
    const token = await getToken();
    if (!token) return;
    try {
      const createRes = await fetch(`${API_BASE}/room/create`, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ type: 'private', category: 'JavaScript', quiz_type: 'technical', max_players: 10 }),
      });
      const createJson = await createRes.json();
      log(`Create: ${createRes.status} | ${JSON.stringify(createJson)}`, createRes.ok ? 'ok' : 'err');
      const code = createJson.code ?? createJson.room?.code;
      if (!code) { log('❌ No code', 'err'); return; }

      const startRes = await fetch(`${API_BASE}/room/${code}/start`, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({}),
      });
      const startJson = await startRes.json();
      log(`Start: ${startRes.status} | ${JSON.stringify(startJson)}`, startRes.ok ? 'ok' : 'err');
    } catch (e: any) {
      log(`❌ ${e.message}`, 'err');
    }
  };

  const testAllApis = async () => {
    log('══ Full API Test ══', 'info');
    const token = await getToken();
    if (!token) return;

    const endpoints: { label: string; method: string; path: string; body?: object }[] = [
      { label: 'join-public', method: 'POST', path: '/room/join-public', body: { category: 'JavaScript', quiz_type: 'technical' } },
      { label: 'create-private', method: 'POST', path: '/room/create', body: { type: 'private', category: 'JavaScript', quiz_type: 'technical' } },
      { label: 'master-categories', method: 'GET', path: '/master-categories?type=technical' },
      { label: 'categories', method: 'GET', path: '/categories' },
      { label: 'user-stats', method: 'GET', path: '/user/stats' },
    ];

    for (const ep of endpoints) {
      try {
        const res = await fetch(`${API_BASE}${ep.path}`, {
          method: ep.method,
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          ...(ep.body ? { body: JSON.stringify(ep.body) } : {}),
        });
        const text = await res.text();
        let preview = text.slice(0, 120);
        log(`${ep.label}: ${res.status} → ${preview}`, res.ok ? 'ok' : 'err');
      } catch (e: any) {
        log(`${ep.label}: ❌ ${e.message}`, 'err');
      }
    }
    log('══ Done ══', 'info');
  };

  // ── WebSocket Test ─────────────────────────────────────────────────────────

  const testWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    log('── Test: WebSocket ──', 'info');
    log(`URL: ${WS_URL}`, 'info');
    setWsStatus('connecting');

    try {
      const ws = new WebSocket(`${WS_URL}?protocol=7&client=js&version=8.4.0`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsStatus('connected');
        log('✅ WebSocket OPEN', 'ok');
      };

      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          log(`📨 ${msg.event} ${msg.channel ? `[${msg.channel}]` : ''}`, 'data');

          if (msg.event === 'pusher:connection_established') {
            const d = typeof msg.data === 'string' ? JSON.parse(msg.data) : msg.data;
            log(`✅ Pusher connected | socket_id: ${d.socket_id}`, 'ok');
            // Subscribe to a test room channel
            ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { channel: 'room.TEST01' } }));
            log('📡 Subscribed to room.TEST01', 'info');
          }
          if (msg.event === 'pusher:subscription_succeeded') {
            log(`✅ Subscribed to: ${msg.channel}`, 'ok');
          }
          if (msg.event === 'pusher:ping') {
            ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
            log('🏓 Pong sent', 'info');
          }
          if (msg.event?.includes('room.updated') || msg.event?.includes('RoomEvent')) {
            log(`🎮 Room event: ${JSON.stringify(msg.data).slice(0, 100)}`, 'ok');
          }
        } catch {
          log(`📨 Raw: ${e.data?.slice(0, 80)}`, 'data');
        }
      };

      ws.onerror = () => {
        setWsStatus('error');
        log('❌ WebSocket ERROR', 'err');
      };

      ws.onclose = (e) => {
        setWsStatus('idle');
        log(`🔌 WebSocket CLOSED (code: ${e.code})`, 'warn');
        wsRef.current = null;
      };

      setTimeout(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
          log('⏰ Test complete — closed after 20s', 'info');
        }
      }, 20000);
    } catch (e: any) {
      setWsStatus('error');
      log(`❌ WS init failed: ${e.message}`, 'err');
    }
  };

  const disconnectWS = () => {
    wsRef.current?.close();
    wsRef.current = null;
    setWsStatus('idle');
    log('🔌 Manually disconnected', 'warn');
  };

  const clearLogs = () => setLogs([]);

  const WS_COLOR = { idle: '#888', connecting: '#F5A623', connected: '#4CAF50', error: '#D8604C' }[wsStatus];

  const logColor = (type: string) => {
    if (type === 'ok') return '#4CAF50';
    if (type === 'err') return '#D8604C';
    if (type === 'warn') return '#F5A623';
    if (type === 'data') return '#7EB8D4';
    return '#CCC';
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#1C243B" />
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>🛠 API & WebSocket Debugger</Text>
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: WS_COLOR }]} />
            <Text style={[styles.statusText, { color: WS_COLOR }]}>WS: {wsStatus.toUpperCase()}</Text>
          </View>
        </View>

        {/* Buttons */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.btnRow} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#375C53' }]} onPress={testAuth}>
            <Text style={styles.btnText}>🔑 Auth</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#375C53' }]} onPress={testRoomJoinPublic}>
            <Text style={styles.btnText}>🌐 Join Public</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#375C53' }]} onPress={testRoomState}>
            <Text style={styles.btnText}>📊 Room State</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#375C53' }]} onPress={testRoomStart}>
            <Text style={styles.btnText}>🚀 Start Room</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#4A6FA5' }]} onPress={testAllApis}>
            <Text style={styles.btnText}>🔗 All APIs</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: wsStatus === 'connected' ? '#D8604C' : '#6A4C93' }]} onPress={wsStatus === 'connected' ? disconnectWS : testWebSocket}>
            <Text style={styles.btnText}>{wsStatus === 'connected' ? '🔌 Disconnect WS' : '📡 Test WS'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#555' }]} onPress={clearLogs}>
            <Text style={styles.btnText}>🗑 Clear</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Logs */}
        <View style={styles.logBox}>
          <Text style={styles.logHeader}>Console ({logs.length})</Text>
          <ScrollView ref={scrollRef} style={styles.logScroll} showsVerticalScrollIndicator={false}>
            {logs.length === 0 && <Text style={styles.emptyText}>Tap a button to start testing...</Text>}
            {logs.map((l, i) => (
              <Text key={i} style={[styles.logLine, { color: logColor(l.type) }]}>{l.msg}</Text>
            ))}
          </ScrollView>
        </View>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#1C243B' },
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2E3A50',
  },
  title: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },
  btnRow: { maxHeight: 52, paddingVertical: 8 },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  btnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  logBox: { flex: 1, margin: 12, backgroundColor: '#111827', borderRadius: 16, padding: 12 },
  logHeader: { color: '#666', fontSize: 11, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  logScroll: { flex: 1 },
  logLine: { fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginBottom: 3, lineHeight: 16 },
  emptyText: { color: '#444', fontSize: 13, textAlign: 'center', marginTop: 40 },
});

export default RealTimeDebugger;
