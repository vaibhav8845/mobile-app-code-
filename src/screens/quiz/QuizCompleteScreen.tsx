import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, TouchableOpacity,
  Platform, Dimensions, StatusBar, ScrollView, Share,
} from 'react-native';
import { useLang } from './LanguageContext';

const { width } = Dimensions.get('window');

const QuizCompleteScreen = ({ onHome, onPlayAgain, onLeaderboard, score, total }: {
  onHome: () => void;
  onPlayAgain?: () => void;
  onLeaderboard?: () => void;
  score?: number;
  total?: number;
}) => {
  const { tr } = useLang();
  // --- YOUR EXISTING LOGIC (UNCHANGED) ---
  const [finalScore, setFinalScore] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);

  useEffect(() => {
    setFinalScore(score || 0);
    setTotalQuestions(total || 0);
  }, [score, total]);

  const totalMarks = totalQuestions * 10;
  const correct = Math.round(finalScore / 10);
  const wrong = totalQuestions - correct;
  const accuracy = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;
  const isPass = accuracy >= 60;

  const handleShare = async () => {
    const msg =
      `🎯 I just scored ${finalScore}/${totalMarks} on a Quiz!\n` +
      `✅ ${tr.correct}: ${correct}  ❌ ${tr.wrong}: ${wrong}  🎯 ${tr.accuracy}: ${accuracy}%\n` +
      `${isPass ? tr.greatJob : tr.keepTrying}\n\n` +
      `👉 Download the app: https://play.google.com/store/apps/details?id=com.interviewaxis`;
    try {
      await Share.share({ message: msg, title: 'My Quiz Score' });
    } catch (_) {}
  };

  const ACTIONS = [
    { icon: '↺', label: tr.playAgain, color: '#4D807E', onPress: onPlayAgain ?? onHome },
    { icon: '👁', label: tr.review, color: '#85B293', onPress: () => {} },
    { icon: '↗', label: tr.shareScore, color: '#EDA665', onPress: handleShare },
    { icon: '📄', label: tr.generatePdf, color: '#69B2F4', onPress: () => {} },
    { icon: '⌂', label: tr.home, color: '#F27778', onPress: onHome },
    { icon: '🏆', label: tr.leaderboard, color: '#8B9197', onPress: onLeaderboard ?? onHome },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" translucent={false} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        {/* --- HEADER --- */}
        <Text style={styles.headerText}>{tr.score}</Text>

        {/* --- SCORE RINGS --- */}
        <View style={styles.scoreOuterRing}>
          <View style={styles.scoreMiddleRing}>
            <View style={styles.scoreInnerCircle}>
              <Text style={styles.yourScoreText}>{tr.yourScore}</Text>
              
              <View style={styles.scoreNumberContainer}>
                <Text style={styles.scoreNumber}>{finalScore}</Text>
                <Text style={styles.scoreUnit}>pt</Text>
              </View>

              {/* Your existing Pass/Fail label, styled cleanly */}
              <Text style={[styles.passLabel, { color: isPass ? '#7BA48E' : '#D46B67' }]}>
                {isPass ? tr.greatJob : tr.keepTrying}
              </Text>
            </View>
          </View>
        </View>

        {/* --- STATS CARD --- */}
        <View style={styles.statsCard}>
          
          {/* Left Column */}
          <View style={styles.statColumn}>
            <View style={styles.statRow}>
              <View style={[styles.dot, { backgroundColor: '#7BA48E' }]} />
              <Text style={[styles.statValue, { color: '#7BA48E' }]}>
                {String(correct).padStart(2, '0')}
              </Text>
              <Text style={styles.statLabel}>{tr.correct}</Text>
            </View>
            
            <View style={[styles.statRow, { marginTop: 16 }]}>
              <Text style={styles.statIcon}>⏱</Text>
              <Text style={[styles.statLabel, { marginLeft: 6 }]}>{tr.accuracy}</Text>
              <Text style={[styles.statSubValue, { color: '#4A7678' }]}> {accuracy}%</Text>
            </View>
          </View>

          {/* Vertical Divider */}
          <View style={styles.divider} />

          {/* Right Column (Kept your "Total Questions" logic instead of Avg Speed to preserve your functionality) */}
          <View style={styles.statColumn}>
            <View style={styles.statRow}>
              <View style={[styles.dot, { backgroundColor: '#D46B67' }]} />
              <Text style={[styles.statValue, { color: '#D46B67' }]}>
                {String(wrong).padStart(2, '0')}
              </Text>
              <Text style={styles.statLabel}>{tr.wrong}</Text>
            </View>
            
            <View style={[styles.statRow, { marginTop: 16 }]}>
              <Text style={styles.statIcon}>📋</Text>
              <Text style={[styles.statLabel, { marginLeft: 6 }]}>{tr.totalQ}</Text>
              <Text style={[styles.statSubValue, { color: '#4A7678' }]}> {totalQuestions}</Text>
            </View>
          </View>

        </View>

        {/* --- ACTION BUTTONS GRID --- */}
        <View style={styles.actionGrid}>
          {ACTIONS.map((action, i) => (
            <View key={i} style={styles.actionButtonWrapper}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={action.onPress}
                style={[styles.actionIconContainer, { backgroundColor: action.color, shadowColor: action.color }]}
              >
                <Text style={styles.actionIconText}>{action.icon}</Text>
              </TouchableOpacity>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </View>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1, 
    backgroundColor: '#F5F2EA', // Exact cream background from image
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  scroll: { 
    alignItems: 'center', 
    paddingBottom: 40 
  },
  headerText: {
    fontSize: 18, 
    fontWeight: '800', 
    color: '#4D807E',
    letterSpacing: 1.5, 
    marginTop: 20,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },

  // --- SCORE RINGS ---
  scoreOuterRing: {
    width: width * 0.75, 
    height: width * 0.75,
    borderRadius: (width * 0.75) / 2,
    backgroundColor: '#EBE6D8',
    justifyContent: 'center', 
    alignItems: 'center', 
    marginTop: 30,
  },
  scoreMiddleRing: {
    width: width * 0.6, 
    height: width * 0.6,
    borderRadius: (width * 0.6) / 2,
    backgroundColor: '#F9F8F4',
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: '#C4BC9F', 
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3, 
    shadowRadius: 20, 
    elevation: 10,
  },
  scoreInnerCircle: {
    width: width * 0.45, 
    height: width * 0.45,
    borderRadius: (width * 0.45) / 2,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: '#D3CCB5', 
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, 
    shadowRadius: 10, 
    elevation: 5,
  },
  yourScoreText: {
    fontSize: 16, 
    color: '#333',
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 4,
  },
  scoreNumberContainer: { 
    flexDirection: 'row', 
    alignItems: 'baseline' 
  },
  scoreNumber: {
    fontSize: 52, 
    fontWeight: '900', 
    color: '#4A7A7B',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  scoreUnit: {
    fontSize: 22, 
    fontWeight: '900', 
    color: '#4A7A7B',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', 
    marginLeft: 2,
  },
  passLabel: { 
    fontSize: 12, 
    fontWeight: '800', 
    marginTop: 6,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },

  // --- STATS CARD ---
  statsCard: {
    width: width * 0.9, 
    backgroundColor: '#FFFFFF',
    borderRadius: 20, 
    flexDirection: 'row',
    paddingVertical: 24, 
    paddingHorizontal: 16, 
    marginTop: 40,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05, 
    shadowRadius: 12, 
    elevation: 3,
  },
  statColumn: { 
    flex: 1, 
    paddingHorizontal: 10 
  },
  divider: { 
    width: 1, 
    backgroundColor: '#EAE6D9', 
    marginVertical: 10 
  },
  statRow: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  dot: { 
    width: 10, 
    height: 10, 
    borderRadius: 5, 
    marginRight: 8 
  },
  statValue: {
    fontSize: 26, 
    fontWeight: '900', 
    marginRight: 8,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  statLabel: {
    fontSize: 13, 
    color: '#555', 
    fontWeight: '800',
    textTransform: 'uppercase',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  statSubValue: {
    fontSize: 16, 
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },

  // --- ACTION BUTTONS ---
  actionGrid: {
    flexDirection: 'row', 
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: width * 0.85, 
    marginTop: 40,
  },
  actionButtonWrapper: { 
    width: '30%', 
    alignItems: 'center', 
    marginBottom: 30 
  },
  actionIconContainer: {
    width: 60, 
    height: 60, 
    borderRadius: 30,
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 10,
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.6, 
    shadowRadius: 10, 
    elevation: 8,
  },
  actionIconText: { fontSize: 24, color: '#FFF', fontWeight: '700' },
  statIcon: { fontSize: 16, marginRight: 6 },
  actionLabel: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
});

export default QuizCompleteScreen;