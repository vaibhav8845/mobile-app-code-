import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  TextInput, ActivityIndicator, Alert, Platform, StatusBar,
} from 'react-native';
import { roomApi } from '../../services/quiz/roomApi';
import { useLang } from './LanguageContext';

const GameModeScreen = ({ category, onRoomReady, onBack }) => {
  const { tr, language } = useLang();
  const [loading, setLoading] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState('select');

  const extractRoom = (res) => res?.room ?? res;

  const getQuizType = () => {
    const t = category?.type || category?.quiz_type || '';
    if (t === 'non-technical' || t === 'non_technical') return 'non-technical';
    return 'technical';
  };

  const getCategoryName = () => category?.name || 'JavaScript';

  const handlePublic = async () => {
    setLoading(true);
    try {
      const res = await roomApi.joinPublic(getCategoryName(), getQuizType(), language);
      if (res.error) throw new Error(res.error);
      const room = extractRoom(res);
      if (!room?.code) throw new Error(`Invalid room response: ${JSON.stringify(res)}`);
      onRoomReady(room);
    } catch (e) {
      Alert.alert('Error', e.message?.includes('authenticated') ? tr.sessionExpiredMsg : e.message || tr.failedJoinPublic);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePrivate = async () => {
    setLoading(true);
    try {
      const res = await roomApi.create('private', getCategoryName(), getQuizType(), 10, language);
      if (res.error) throw new Error(res.error);
      const room = extractRoom(res);
      if (!room?.code) throw new Error(`Invalid room response: ${JSON.stringify(res)}`);
      onRoomReady(room);
    } catch (e) {
      Alert.alert('Error', e.message?.includes('authenticated') ? tr.sessionExpiredMsg : e.message || tr.failedCreateRoom);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = async () => {
    if (joinCode.trim().length < 6) {
      Alert.alert(tr.invalidCode, tr.enterSixCharCode);
      return;
    }
    setLoading(true);
    try {
      const res = await roomApi.join(joinCode.trim().toUpperCase(), language);
      if (res.error) throw new Error(res.error);
      const room = extractRoom(res);
      if (!room?.code) throw new Error('Invalid room response');
      onRoomReady(room);
    } catch (e) {
      Alert.alert('Error', e.message || tr.roomNotFound);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" translucent={false} />
        <View style={styles.center}>
          <View style={styles.loadingCircle}>
            <ActivityIndicator size="large" color="#375C53" />
          </View>
          <Text style={styles.loadingText}>{tr.settingUpRoom}</Text>
          <Text style={styles.loadingSubText}>{tr.settingUpRoomSub}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" translucent={false} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={onBack} activeOpacity={0.7}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.titleContainer}>
          <View style={styles.badge}>
            <Text style={styles.badgeIcon}>🎮</Text>
            <Text style={styles.badgeText}>{tr.multiplayer}</Text>
          </View>
          <Text style={styles.title}>{tr.chooseMode}</Text>
          <Text style={styles.subtitle}>{getCategoryName()}</Text>
        </View>

        {mode === 'select' ? (
          <View style={styles.cardsContainer}>
            <TouchableOpacity style={styles.card} onPress={handlePublic} activeOpacity={0.8}>
              <View style={[styles.cardIconWrapper, { backgroundColor: '#E8F1EC' }]}>
                <Text style={styles.cardIcon}>🌐</Text>
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>{tr.joinPublicRoom}</Text>
                <Text style={styles.cardDesc}>{tr.autoMatchPlayers}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.card} onPress={handleCreatePrivate} activeOpacity={0.8}>
              <View style={[styles.cardIconWrapper, { backgroundColor: '#FCECEC' }]}>
                <Text style={styles.cardIcon}>🔒</Text>
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>{tr.createPrivateRoom}</Text>
                <Text style={styles.cardDesc}>{tr.inviteFriends}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.card} onPress={() => setMode('join')} activeOpacity={0.8}>
              <View style={[styles.cardIconWrapper, { backgroundColor: '#F0F5FA' }]}>
                <Text style={styles.cardIcon}>🔑</Text>
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>{tr.joinWithCode}</Text>
                <Text style={styles.cardDesc}>{tr.enterInviteCode}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.joinBox}>
            <View style={styles.joinIconContainer}>
              <Text style={styles.joinIcon}>#</Text>
            </View>
            <Text style={styles.joinLabel}>{tr.enterRoomCode}</Text>

            <TextInput
              style={styles.codeInput}
              value={joinCode}
              onChangeText={setJoinCode}
              placeholder={tr.roomCodePlaceholder}
              placeholderTextColor="#B0B5C0"
              autoCapitalize="characters"
              maxLength={6}
              autoCorrect={false}
              autoFocus={true}
            />

            <TouchableOpacity
              style={[styles.joinBtn, joinCode.length < 6 && styles.joinBtnDisabled]}
              onPress={handleJoinByCode}
              activeOpacity={0.8}
              disabled={joinCode.length < 6}
            >
              <Text style={styles.joinBtnText}>{tr.joinRoom}</Text>
              <Text style={styles.joinArrow}>→</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.backLinkBtn} onPress={() => setMode('select')}>
              <Text style={styles.backLink}>{tr.goBackBtn}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F2EA' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingCircle: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFF',
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    shadowColor: '#375C53', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15, shadowRadius: 16, elevation: 8,
  },
  loadingText: {
    fontSize: 20, fontWeight: '700', color: '#2C3440',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  loadingSubText: { fontSize: 14, color: '#888', marginTop: 6, fontWeight: '500' },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 30 : 20,
    paddingBottom: 10,
  },
  iconButton: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#EBE6D8',
    justifyContent: 'center', alignItems: 'center',
  },
  backIcon: { fontSize: 20, color: '#2C3440', fontWeight: '600' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 10 },
  titleContainer: { alignItems: 'center', marginBottom: 40 },
  badge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F1EC',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 16,
  },
  badgeIcon: { fontSize: 14, marginRight: 6 },
  badgeText: { fontSize: 12, fontWeight: '700', color: '#4A7A7B', marginLeft: 6, letterSpacing: 1 },
  title: {
    fontSize: 34, fontWeight: '800', color: '#1C243B', textAlign: 'center', marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  subtitle: { fontSize: 15, color: '#777', textAlign: 'center', fontWeight: '600' },
  cardsContainer: { marginTop: 10 },
  card: {
    backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 16,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04, shadowRadius: 12, elevation: 4,
  },
  cardIconWrapper: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardIcon: { fontSize: 24 },
  cardTextContainer: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#2C3440', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#8A8F9B', fontWeight: '500' },
  chevron: { fontSize: 20, color: '#C4C8D0', fontWeight: '300' },
  joinBox: {
    alignItems: 'center', backgroundColor: '#FFF', borderRadius: 32, padding: 32,
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05, shadowRadius: 20, elevation: 6, marginTop: 20,
  },
  joinIconContainer: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#E8F1EC',
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
  },
  joinIcon: { fontSize: 32, color: '#4D807E', fontWeight: '600' },
  joinLabel: {
    fontSize: 18, color: '#2C3440', fontWeight: '700', marginBottom: 24,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  codeInput: {
    backgroundColor: '#F9F8F4', borderRadius: 16, borderWidth: 1, borderColor: '#EBE6D8',
    padding: 20, fontSize: 32, fontWeight: '800', letterSpacing: 12,
    textAlign: 'center', width: '100%', marginBottom: 30, color: '#1C243B',
  },
  joinBtn: {
    backgroundColor: '#375C53', borderRadius: 20, paddingVertical: 18, paddingHorizontal: 40,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    width: '100%', marginBottom: 20,
    shadowColor: '#375C53', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 8,
  },
  joinBtnDisabled: { backgroundColor: '#A9C1BC', shadowOpacity: 0, elevation: 0 },
  joinBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  joinArrow: { color: '#FFF', fontSize: 16, marginLeft: 8 },
  backLinkBtn: { padding: 10 },
  backLink: { color: '#8A8F9B', fontSize: 15, fontWeight: '600' },
});

export default GameModeScreen;
