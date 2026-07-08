import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Platform, StatusBar } from 'react-native';
import { useLang } from './LanguageContext';

const LevelSelectScreen = ({ category, onLevelSelect, onBack }: { category: any; onLevelSelect: (level: string) => void; onBack: () => void }) => {
  const { tr } = useLang();
  const LEVELS = [
    { id: 'easy', emoji: '🟢', label: tr.easy, desc: tr.easyDesc, color: '#4CAF50', bg: '#E8F5E9' },
    { id: 'medium', emoji: '🟡', label: tr.medium, desc: tr.mediumDesc, color: '#F59E0B', bg: '#FEF3C7' },
    { id: 'difficult', emoji: '🔴', label: tr.difficult, desc: tr.difficultDesc, color: '#D8604C', bg: '#FCECEC' },
  ];
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" />
      <View style={styles.container}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{tr.selectDifficulty}</Text>
        <Text style={styles.subtitle}>{category?.name || 'Quiz'}</Text>
        <View style={styles.list}>
          {LEVELS.map(level => (
            <TouchableOpacity key={level.id} style={[styles.card, { borderColor: level.color }]} activeOpacity={0.85} onPress={() => onLevelSelect(level.id)}>
              <View style={[styles.iconBg, { backgroundColor: level.bg }]}>
                <Text style={styles.emoji}>{level.emoji}</Text>
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{level.label}</Text>
                <Text style={styles.cardDesc}>{level.desc}</Text>
              </View>
              <Text style={[styles.arrow, { color: level.color }]}>→</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F2EA' },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: Platform.OS === 'android' ? 40 : 20 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#EBE6D8', justifyContent: 'center', alignItems: 'center', marginBottom: 32 },
  backText: { fontSize: 22, color: '#2C3440', fontWeight: '600' },
  title: { fontSize: 28, fontWeight: '800', color: '#1C243B', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#888', fontWeight: '600', marginBottom: 32, textTransform: 'uppercase', letterSpacing: 1 },
  list: { gap: 16 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 20, padding: 20, borderWidth: 2, elevation: 3 },
  iconBg: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  emoji: { fontSize: 26 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#1C243B', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#888', fontWeight: '500' },
  arrow: { fontSize: 22, fontWeight: '700' },
});

export default LevelSelectScreen;
