import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  Platform, StatusBar, FlatList, TextInput,
} from 'react-native';
import { useLang } from './LanguageContext';
import { languageOptions, Language } from './translations';

const LANG_EMOJIS: Record<Language, string> = {
  english: '🇬🇧', hindi: '🇮🇳', urdu: '🇵🇰',
  bengali: '🇧🇩', tamil: '🇮🇳', telugu: '🇮🇳', marathi: '🇮🇳',
  gujarati: '🇮🇳', kannada: '🇮🇳', malayalam: '🇮🇳', punjabi: '🇮🇳',
  spanish: '🇪🇸', french: '🇫🇷', german: '🇩🇪', portuguese: '🇵🇹',
  italian: '🇮🇹', russian: '🇷🇺', chineseSimplified: '🇨🇳',
  chineseTraditional: '🇹🇼', japanese: '🇯🇵', korean: '🇰🇷',
  arabic: '🇸🇦', turkish: '🇹🇷', dutch: '🇳🇱', polish: '🇵🇱',
  swedish: '🇸🇪', danish: '🇩🇰', finnish: '🇫🇮', norwegian: '🇳🇴',
  greek: '🇬🇷', czech: '🇨🇿', romanian: '🇷🇴', hungarian: '🇭🇺',
  thai: '🇹🇭', vietnamese: '🇻🇳', indonesian: '🇮🇩', malay: '🇲🇾',
  hebrew: '🇮🇱',
};

const LanguageSelectScreen = ({
  category,
  onLanguageSelect,
  onBack,
  selectedLanguage,
}: {
  category: any;
  onLanguageSelect: (language: string) => void;
  onBack: () => void;
  selectedLanguage?: string;
}) => {
  const { tr } = useLang();
  const [search, setSearch] = useState('');

  const filtered = languageOptions.filter(l =>
    tr[l.labelKey].toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" />
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>{tr.selectLanguage}</Text>
            <Text style={styles.subtitle}>{category?.name || 'Quiz'}</Text>
          </View>
        </View>

        {/* Search */}
        <TextInput
          style={styles.search}
          placeholder="Search language..."
          placeholderTextColor="#AAA"
          value={search}
          onChangeText={setSearch}
        />

        {/* List */}
        <FlatList
          data={filtered}
          keyExtractor={item => item.value}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isSelected = selectedLanguage === item.value;
            return (
              <TouchableOpacity
                style={[styles.card, isSelected && styles.cardSelected]}
                activeOpacity={0.85}
                onPress={() => onLanguageSelect(item.value)}
              >
                <Text style={styles.emoji}>{LANG_EMOJIS[item.value]}</Text>
                <View style={styles.cardText}>
                  <Text style={[styles.cardTitle, isSelected && styles.cardTitleSelected]}>
                    {tr[item.labelKey]}
                  </Text>
                  <Text style={styles.cardDesc}>{tr[item.descKey]}</Text>
                </View>
                {isSelected && <Text style={styles.check}>✓</Text>}
              </TouchableOpacity>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F2EA' },
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? 40 : 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, marginBottom: 16 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#EBE6D8', justifyContent: 'center', alignItems: 'center' },
  backText: { fontSize: 22, color: '#2C3440', fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '800', color: '#1C243B', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  subtitle: { fontSize: 12, color: '#888', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  search: { marginHorizontal: 24, marginBottom: 12, backgroundColor: '#FFF', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, color: '#1C243B', borderWidth: 1.5, borderColor: '#E0D9CC', elevation: 2 },
  list: { paddingHorizontal: 24, paddingBottom: 40, gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#E8E4D9', elevation: 2 },
  cardSelected: { borderColor: '#375C53', backgroundColor: '#F0F7F5' },
  emoji: { fontSize: 28, marginRight: 14 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#1C243B', marginBottom: 2 },
  cardTitleSelected: { color: '#375C53' },
  cardDesc: { fontSize: 12, color: '#888' },
  check: { fontSize: 18, color: '#375C53', fontWeight: '800' },
});

export default LanguageSelectScreen;
