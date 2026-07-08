import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, TouchableOpacity,
  Image, ScrollView, ActivityIndicator, Platform, StatusBar,
} from 'react-native';
import { API_BASE_URL } from '../../services/quiz/config';
import { quizApi } from '../../services/quiz/api';
import BottomNavigation from '../../components/quiz/BottomNavigation';
import { useLang } from './LanguageContext';

const MEDAL = ['🥇', '🥈', '🥉'];
const AVATAR_COLORS = ['#375C53', '#D6892D', '#5B7FA6', '#8B5CF6', '#D8604C', '#72A383', '#E67E22', '#2980B9'];

const avatar = (player: any) =>
  player.profile_image
    ? { uri: `${API_BASE_URL}/${player.profile_image}` }
    : null;

const initials = (name: string) =>
  (name ?? '?').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();

const LeaderboardScreen = ({ activeTab, onTabChange }: { activeTab: string; onTabChange: (tab: string) => void }) => {
  const { tr } = useLang();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => { fetchLeaderboard(); }, []);

  const fetchLeaderboard = async () => {
    try {
      const data = await quizApi.getLeaderboard();
      setLeaderboard(Array.isArray(data) ? data : []);
    } catch (_) {
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#375C53" />
          <Text style={styles.loadingText}>{tr.loadingLeaderboard}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  // Podium order: 2nd, 1st, 3rd — only include if player exists
  const podiumOrder = [
    top3[1] ? { ...top3[1], podiumRank: 2, podiumHeight: 90 } : null,
    top3[0] ? { ...top3[0], podiumRank: 1, podiumHeight: 120 } : null,
    top3[2] ? { ...top3[2], podiumRank: 3, podiumHeight: 70 } : null,
  ].filter(Boolean);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{tr.leaderboardTitle}</Text>
          <Text style={styles.subtitle}>{tr.topPlayers} {leaderboard.length} {tr.players}</Text>
        </View>

        {leaderboard.length === 0 ? (
          <View style={styles.center}>
            <Text style={{ fontSize: 60 }}>🏆</Text>
            <Text style={styles.emptyText}>{tr.noPlayers}</Text>
            <Text style={styles.emptySubtext}>{tr.completeToAppear}</Text>
          </View>
        ) : (
          <>
            {/* ── Podium ── */}
            <View style={styles.podiumRow}>
              {podiumOrder.map((player: any) => {
                const rank = player.podiumRank;
                const img = avatar(player);
                const color = AVATAR_COLORS[(player.rank - 1) % AVATAR_COLORS.length];
                return (
                  <View key={player.id} style={[styles.podiumCol, { marginTop: rank === 1 ? 0 : rank === 2 ? 30 : 50 }]}>
                    {rank === 1 && <Text style={styles.crownEmoji}>👑</Text>}
                    <View style={[styles.podiumAvatarWrap, { borderColor: rank === 1 ? '#FFD700' : rank === 2 ? '#C0C0C0' : '#CD7F32' }]}>
                      {img
                        ? <Image source={img} style={styles.podiumAvatar} />
                        : <View style={[styles.podiumAvatar, { backgroundColor: color, justifyContent: 'center', alignItems: 'center' }]}>
                            <Text style={styles.podiumInitials}>{initials(player.name)}</Text>
                          </View>
                      }
                    </View>
                    <Text style={styles.podiumMedal}>{MEDAL[rank - 1]}</Text>
                    <Text style={styles.podiumName} numberOfLines={1}>{player.name?.split(' ')[0]}</Text>
                    <Text style={styles.podiumScore}>{player.total_score ?? 0} {tr.pts}</Text>
                    <View style={[styles.podiumBase, { height: player.podiumHeight, backgroundColor: rank === 1 ? '#375C53' : rank === 2 ? '#6A9C96' : '#A8C5BE' }]}>
                      <Text style={styles.podiumRankNum}>#{rank}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* ── Rest of list ── */}
            <View style={styles.listWrap}>
              {rest.map((player) => {
                const img = avatar(player);
                const color = AVATAR_COLORS[(player.rank - 1) % AVATAR_COLORS.length];
                const isOpen = expanded === player.id;
                const isMe = player.is_me;

                return (
                  <TouchableOpacity
                    key={player.id}
                    activeOpacity={0.85}
                    onPress={() => setExpanded(isOpen ? null : player.id)}
                    style={[styles.card, isMe && styles.cardMe]}
                  >
                    {/* Row */}
                    <View style={styles.cardRow}>
                      <Text style={styles.cardRank}>#{player.rank}</Text>

                      {img
                        ? <Image source={img} style={styles.cardAvatar} />
                        : <View style={[styles.cardAvatar, { backgroundColor: color, justifyContent: 'center', alignItems: 'center' }]}>
                            <Text style={styles.cardInitials}>{initials(player.name)}</Text>
                          </View>
                      }

                      <View style={styles.cardInfo}>
                        <View style={styles.cardNameRow}>
                          <Text style={styles.cardName} numberOfLines={1}>{player.name}</Text>
                          {isMe && <View style={styles.youBadge}><Text style={styles.youText}>{tr.you}</Text></View>}
                        </View>
                        <Text style={styles.cardMeta}>Lv.{player.level ?? 1} · {player.total_quizzes ?? 0} quizzes · 🔥{player.streak ?? 0}</Text>
                      </View>

                      <View style={styles.cardRight}>
                        <Text style={styles.cardScore}>{player.total_score}</Text>
                        <Text style={styles.cardScoreLabel}>{tr.pts}</Text>
                      </View>

                      <Text style={styles.chevron}>{isOpen ? '▲' : '▼'}</Text>
                    </View>

                    {/* Expanded detail */}
                    {isOpen && (
                      <View style={styles.detail}>
                        <View style={styles.detailGrid}>
                          <DetailBox label={tr.avgScoreLb} value={`${player.avg_score ?? 0}%`} icon="📊" />
                          <DetailBox label={tr.bestScoreLb} value={`${player.best_score ?? 0}%`} icon="🏆" />
                          <DetailBox label={tr.totalQuizzes} value={player.total_quizzes ?? 0} icon="📝" />
                          <DetailBox label={tr.winStreak} value={player.streak ?? 0} icon="🔥" />
                          <DetailBox label={tr.level} value={`Lv. ${player.level ?? 1}`} icon="⭐" />
                          <DetailBox label={tr.totalPoints} value={player.total_score ?? 0} icon="💎" />
                        </View>

                        {player.top_categories?.length > 0 && (
                          <View style={styles.catSection}>
                            <Text style={styles.catTitle}>{tr.topCategories}</Text>
                            {player.top_categories.map((c: any, i: number) => (
                              <View key={i} style={styles.catRow}>
                                <Text style={styles.catName}>{c.category}</Text>
                                <View style={styles.catBarBg}>
                                  <View style={[styles.catBarFill, { width: `${c.avg}%` as any }]} />
                                </View>
                                <Text style={styles.catAvg}>{c.avg}%</Text>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <BottomNavigation activeTab={activeTab} onTabChange={onTabChange} />
    </SafeAreaView>
  );
};

const DetailBox = ({ label, value, icon }: { label: string; value: any; icon: string }) => (
  <View style={styles.detailBox}>
    <Text style={styles.detailIcon}>{icon}</Text>
    <Text style={styles.detailValue}>{value}</Text>
    <Text style={styles.detailLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F2EA', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
  loadingText: { marginTop: 16, fontSize: 15, color: '#666', fontWeight: '500' },
  emptyText: { fontSize: 20, fontWeight: '700', color: '#1C243B', marginTop: 16 },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
  scroll: { paddingBottom: 100 },

  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: '#1C243B', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  subtitle: { fontSize: 13, color: '#999', fontWeight: '500', marginTop: 2 },

  // Podium
  podiumRow: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end',
    paddingHorizontal: 20, marginTop: 16, marginBottom: 24,
  },
  podiumCol: { alignItems: 'center', width: 110 },
  crownEmoji: { fontSize: 28, marginBottom: 4 },
  podiumAvatarWrap: {
    borderWidth: 3, borderRadius: 40,
    marginBottom: 6, overflow: 'hidden',
  },
  podiumAvatar: { width: 68, height: 68, borderRadius: 34 },
  podiumInitials: { fontSize: 22, fontWeight: '800', color: '#FFF' },
  podiumMedal: { fontSize: 20, marginBottom: 2 },
  podiumName: { fontSize: 13, fontWeight: '700', color: '#1C243B', marginBottom: 2, maxWidth: 90, textAlign: 'center' },
  podiumScore: { fontSize: 12, color: '#666', fontWeight: '600', marginBottom: 6 },
  podiumBase: {
    width: 90, borderTopLeftRadius: 10, borderTopRightRadius: 10,
    justifyContent: 'flex-start', alignItems: 'center', paddingTop: 8,
  },
  podiumRankNum: { color: '#FFF', fontWeight: '800', fontSize: 16 },

  // List
  listWrap: { paddingHorizontal: 16 },
  card: {
    backgroundColor: '#FFF', borderRadius: 20, marginBottom: 10,
    paddingHorizontal: 16, paddingVertical: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  cardMe: { borderWidth: 1.5, borderColor: '#375C53', backgroundColor: '#F0F7F5' },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  cardRank: { fontSize: 13, fontWeight: '700', color: '#AAA', width: 32 },
  cardAvatar: { width: 44, height: 44, borderRadius: 22, marginRight: 12 },
  cardInitials: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  cardInfo: { flex: 1 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  cardName: { fontSize: 15, fontWeight: '700', color: '#1C243B', marginRight: 6, maxWidth: 140 },
  youBadge: { backgroundColor: '#375C53', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  youText: { fontSize: 9, fontWeight: '800', color: '#FFF', letterSpacing: 0.5 },
  cardMeta: { fontSize: 11, color: '#999', fontWeight: '500' },
  cardRight: { alignItems: 'flex-end', marginRight: 8 },
  cardScore: { fontSize: 17, fontWeight: '800', color: '#375C53' },
  cardScoreLabel: { fontSize: 10, color: '#AAA', fontWeight: '600' },
  chevron: { fontSize: 10, color: '#CCC', fontWeight: '700' },

  // Expanded detail
  detail: {
    marginTop: 14, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: '#F0EBE0',
  },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  detailBox: {
    width: '31%', backgroundColor: '#F9F8F4', borderRadius: 14,
    padding: 10, alignItems: 'center', marginBottom: 8,
  },
  detailIcon: { fontSize: 18, marginBottom: 4 },
  detailValue: { fontSize: 15, fontWeight: '800', color: '#1C243B' },
  detailLabel: { fontSize: 10, color: '#999', fontWeight: '500', marginTop: 2, textAlign: 'center' },

  catSection: { marginTop: 8 },
  catTitle: { fontSize: 12, fontWeight: '700', color: '#888', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  catName: { fontSize: 12, color: '#555', fontWeight: '600', width: 100 },
  catBarBg: { flex: 1, height: 6, backgroundColor: '#EAE6DC', borderRadius: 3, overflow: 'hidden', marginHorizontal: 8 },
  catBarFill: { height: 6, backgroundColor: '#375C53', borderRadius: 3 },
  catAvg: { fontSize: 12, fontWeight: '700', color: '#375C53', width: 36, textAlign: 'right' },

  // Old nav (unused but kept for safety)
  bottomNavWrapper: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  bottomNav: { flexDirection: 'row', backgroundColor: '#FFF', paddingVertical: 10, paddingHorizontal: 20, justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#EEE' },
  navItem: { alignItems: 'center', padding: 8 },
  navItemActive: { alignItems: 'center', padding: 8, backgroundColor: '#375C53', borderRadius: 20, paddingHorizontal: 16 },
  navIcon: { width: 24, height: 24 },
  navTextActive: { color: '#FFF', fontSize: 12, marginTop: 2 },
});

export default LeaderboardScreen;
