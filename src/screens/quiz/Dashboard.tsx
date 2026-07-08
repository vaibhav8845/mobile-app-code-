
import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, Image, TouchableOpacity,
  ScrollView, ActivityIndicator, Platform, StatusBar, TextInput, FlatList, Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { quizApi } from '../../services/quiz/api';
import { API_BASE_URL } from '../../services/quiz/config';
import BottomNavigation from '../../components/quiz/BottomNavigation';
import { useLang } from './LanguageContext';
import { languageOptions, Language } from './translations';

const COLORS = ['#375C53', '#D18431', '#6B5B95', '#88B04B'];
const BG_COLORS = ['#E8F1EC', '#FEF4E3', '#E8E4F0', '#E8F5E9'];
const EMOJIS = ['🗂️', '📋', '📁', '📂'];
const CAT_COLORS = [
  { bgColor: '#FCE4B3', shadowColor: '#E6C687' },
  { bgColor: '#E0D4F5', shadowColor: '#C4B2DF' },
  { bgColor: '#FDC4B4', shadowColor: '#E29E8A' },
  { bgColor: '#BDE0DE', shadowColor: '#9AC1BF' },
  { bgColor: '#F5E6CC', shadowColor: '#D9C9A8' },
  { bgColor: '#D4E8F2', shadowColor: '#B8D4E2' },
];

const LANG_EMOJIS: Record<string, string> = {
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

const LANGUAGES = [
  { id: 'english', emoji: '🇬🇧', label: 'EN' },
  { id: 'hindi',   emoji: '🇮🇳', label: 'HI' },
  { id: 'hinglish',emoji: '🔀',  label: 'HG' },
];

const Dashboard = ({ activeTab, onTabChange, onCategoryClick, onProfileClick, activeRoomCode, onRejoinGame, onJobUrlPlay, selectedLanguage, onLanguageChange }) => {
  const { tr } = useLang();
  const [userName, setUserName] = useState('Player');
  const [profileImage, setProfileImage] = useState('');
  const [stats, setStats] = useState({ totalQuizzes: 0, bestScore: 0, streak: 0, coins: 350, level: 5 });
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [langSearch, setLangSearch] = useState('');

  const [jobUrl, setJobUrl] = useState('');

  // Stepper: always starts at 'type'
  const [step, setStep] = useState<'type' | 'master' | 'category'>('type');
  const [selectionType, setSelectionType] = useState('');
  const [masterCategories, setMasterCategories] = useState<any[]>([]);
  const [masterLoading, setMasterLoading] = useState(false);
  const [selectedMaster, setSelectedMaster] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [catLoading, setCatLoading] = useState(false);

  useEffect(() => {
    loadUserData();
    loadStats();
  }, []);

  // Reload master categories when language changes (if already on master/category step)
  useEffect(() => {
    if (step === 'master' && selectionType) {
      selectType(selectionType);
    } else if (step === 'category' && selectedMaster) {
      selectMaster(selectedMaster);
    }
  }, [selectedLanguage]);

  const handleLanguageChange = async (langId: string) => {
    await AsyncStorage.setItem('selectedLanguage', langId);
    onLanguageChange?.(langId);
    setShowLangPicker(false);
    setLangSearch('');
  };

  const filteredLangs = languageOptions.filter(l => {
    // Use the language value as fallback if label key doesn't exist
    const label = tr[l.labelKey] || l.value;
    return label && typeof label === 'string' && label.toLowerCase().includes(langSearch.toLowerCase());
  });

  const loadUserData = async () => {
    try {
      const raw = await AsyncStorage.getItem('user');
      if (raw) {
        const u = JSON.parse(raw);
        setUserName(u.name || 'Player');
        setProfileImage(u.profile_image || '');
      }
    } catch (_) {}
  };

  const loadStats = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;
      const res = await quizApi.getUserStats();
      const d = res.data || res;
      setStats({
        totalQuizzes: d.total_quizzes || 0,
        bestScore: d.best_score || 0,
        streak: d.streak || 0,
        coins: d.coins || 350,
        level: d.level || 5,
      });
    } catch (_) {}
  };

  const selectType = async (type: string) => {
    setSelectionType(type);
    setMasterLoading(true);
    setMasterCategories([]);
    setStep('master');
    let retries = 3;
    while (retries > 0) {
      try {
        let token = await AsyncStorage.getItem('token');
        if (!token) {
          await new Promise<void>(r => setTimeout(r, 2000));
          token = await AsyncStorage.getItem('token');
        }
        const res = await quizApi.getMasterCategories(type as 'technical' | 'non-technical', selectedLanguage || 'english');
        let data: any[] = [];
        if (Array.isArray(res)) data = res;
        else if (Array.isArray(res?.data)) data = res.data;
        else if (Array.isArray(res?.master_categories)) data = res.master_categories;
        setMasterCategories(data);
        setMasterLoading(false);
        return;
      } catch (e) {
        retries--;
        if (retries > 0) await new Promise<void>(r => setTimeout(r, 1500));
      }
    }
    setMasterCategories([]);
    setMasterLoading(false);
  };

  const selectMaster = async (master: any) => {
    setSelectedMaster(master);
    setCatLoading(true);
    setCategories([]);
    setStep('category');
    try {
      const res = await quizApi.getCategoriesByMasterCategory(master.id, selectedLanguage || 'english');
      let data: any[] = [];
      if (Array.isArray(res)) data = res;
      else if (Array.isArray(res?.data)) data = res.data;
      else if (Array.isArray(res?.categories)) data = res.categories;
      setCategories(data.map((cat, i) => ({
        id: cat.id,
        name: cat.name || cat.category_name,
        title: cat.name || cat.category_name,
        icon: cat.icon || cat.image || '🧠',
        bgColor: CAT_COLORS[i % CAT_COLORS.length].bgColor,
        shadowColor: CAT_COLORS[i % CAT_COLORS.length].shadowColor,
        type: selectionType,
        masterCategoryTitle: master.title,
        masterCategoryId: master.id,
      })));
    } catch (_) {
      setCategories([]);
    } finally {
      setCatLoading(false);
    }
  };

  const selectCategory = async (category: any) => {
    await AsyncStorage.setItem('selectedMasterCategory', JSON.stringify({
      id: selectedMaster.id,
      title: selectedMaster.title,
      type: selectionType,
    }));
    await AsyncStorage.setItem('selectedType', selectionType);
    onCategoryClick(category);
  };

  const getStepNum = () => ({ type: 1, master: 2, category: 3 }[step]);

  const StepDot = ({ num }: { num: number }) => {
    const current = getStepNum();
    const done = num < current;
    const active = num === current;
    return (
      <View style={[styles.stepDot, { backgroundColor: (done || active) ? '#375C53' : '#E0E0E0' }]}>
        <Text style={styles.stepDotText}>{done ? '✓' : num}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F2EA" />
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* HEADER */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greetSub}>{tr.goodDay}</Text>
              <Text style={styles.greetName}>{userName}</Text>
            </View>
            <View style={styles.headerRight}>
              {/* Language Picker */}
              <View style={styles.langWrap}>
                <TouchableOpacity
                  style={styles.langBtn}
                  onPress={() => setShowLangPicker(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.langBtnEmoji}>
                    {LANG_EMOJIS[selectedLanguage || 'english']}
                  </Text>
                  <Text style={styles.langBtnLabel}>
                    {(selectedLanguage || 'english').slice(0, 2).toUpperCase()}
                  </Text>
                  <Text style={styles.langBtnArrow}>▼</Text>
                </TouchableOpacity>
              </View>

              {/* Language Modal */}
              <Modal
                visible={showLangPicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowLangPicker(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => { setShowLangPicker(false); setLangSearch(''); }}
                />
                <View style={styles.modalSheet}>
                  <View style={styles.modalHandle} />
                  <Text style={styles.modalTitle}>{tr.selectLanguage}</Text>
                  <TextInput
                    style={styles.modalSearch}
                    placeholder="Search language..."
                    placeholderTextColor="#AAA"
                    value={langSearch}
                    onChangeText={setLangSearch}
                    autoFocus={false}
                  />
                  <FlatList
                    data={filteredLangs}
                    keyExtractor={item => item.value}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    renderItem={({ item }) => {
                      const isSelected = (selectedLanguage || 'english') === item.value;
                      return (
                        <TouchableOpacity
                          style={[styles.modalItem, isSelected && styles.modalItemActive]}
                          onPress={() => handleLanguageChange(item.value)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.modalItemEmoji}>{LANG_EMOJIS[item.value]}</Text>
                          <Text style={[styles.modalItemLabel, isSelected && styles.modalItemLabelActive]}>
                            {tr[item.labelKey] || item.value}
                          </Text>
                          {isSelected && <Text style={styles.modalItemCheck}>✓</Text>}
                        </TouchableOpacity>
                      );
                    }}
                  />
                </View>
              </Modal>
              <TouchableOpacity onPress={onProfileClick} style={styles.avatarWrap}>
                <Image
                  source={{ uri: profileImage ? `${API_BASE_URL}/${profileImage}` : 'https://cdn-icons-png.flaticon.com/512/4140/4140048.png' }}
                  style={styles.avatar}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* STATS */}
          <View style={styles.statsCard}>
            {[
              { icon: '📖', value: stats.totalQuizzes, label: tr.quizzes, bg: '#E8F1EC' },
              { icon: '🏆', value: stats.bestScore, label: tr.best, bg: '#FEF4E3' },
              { icon: '🔥', value: stats.streak, label: tr.streak, bg: '#FCECEC' },
              { icon: '⭐', value: `Lv.${stats.level}`, label: `🪙 ${stats.coins}`, bg: '#F0F5FA' },
            ].map((s, i, arr) => (
              <React.Fragment key={i}>
                <View style={styles.statBox}>
                  <View style={[styles.statIcon, { backgroundColor: s.bg }]}>
                    <Text style={{ fontSize: 16 }}>{s.icon}</Text>
                  </View>
                  <Text style={styles.statVal}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
                {i < arr.length - 1 && <View style={styles.statDiv} />}
              </React.Fragment>
            ))}
          </View>

          {/* BANNER */}
          <View style={styles.bannerContainer}>
            <View style={styles.bannerContent}>
              <View style={styles.bannerTag}>
                <Text style={styles.bannerTagText}>{tr.dailyChallenge}</Text>
              </View>
              <Text style={styles.bannerTitle}>{tr.complete10} <Text style={styles.bannerYellow}>{tr.quizzes10}</Text></Text>
              <Text style={styles.bannerTitle}>{tr.get1Credit} <Text style={styles.bannerYellow}>{tr.credit1}</Text></Text>
            </View>
            <Image
              source={{ uri: 'https://cdn-icons-png.flaticon.com/512/5701/5701254.png' }}
              style={styles.bannerGraphic}
              resizeMode="contain"
            />
          </View>

          {/* REJOIN */}
          {activeRoomCode && (
            <TouchableOpacity style={styles.rejoinCard} activeOpacity={0.85} onPress={onRejoinGame}>
              <View style={styles.rejoinLeft}>
                <Text style={{ fontSize: 32 }}>🎮</Text>
                <View>
                  <Text style={styles.rejoinTitle}>{tr.gameInProgress}</Text>
                  <Text style={styles.rejoinSub}>{tr.room}{activeRoomCode}</Text>
                </View>
              </View>
              <View style={styles.rejoinBtn}>
                <Text style={styles.rejoinBtnText}>{tr.rejoin}</Text>
              </View>
            </TouchableOpacity>
          )}

          {/* JOB URL CARD */}
          <View style={styles.jobCard}>
            <Text style={styles.jobCardTitle}>{tr.jobPractice}</Text>
            <Text style={styles.jobCardSub}>{tr.jobSub}</Text>
            <View style={styles.jobRow}>
              <TextInput
                style={styles.jobInput}
                placeholder={tr.jobPlaceholder}
                placeholderTextColor="#AAA"
                value={jobUrl}
                onChangeText={setJobUrl}
                autoCapitalize="none"
                keyboardType="url"
              />
              <TouchableOpacity
                style={[styles.jobPlayBtn, !jobUrl.trim() && styles.jobPlayBtnDisabled]}
                disabled={!jobUrl.trim()}
                onPress={() => onJobUrlPlay && onJobUrlPlay(jobUrl.trim())}
                activeOpacity={0.85}
              >
                <Text style={styles.jobPlayText}>{tr.play}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* STEPPER TITLE */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{tr.startQuiz}</Text>
          </View>

          {/* STEPPER CARD */}
          <View style={styles.stepperCard}>

            {/* Step Indicators */}
            <View style={styles.stepRow}>
              <TouchableOpacity style={styles.stepItem} onPress={() => setStep('type')} disabled={step === 'type'}>
                <StepDot num={1} />
                <Text style={[styles.stepLabel, { color: getStepNum() >= 1 ? '#375C53' : '#AAA' }]}>{tr.stepType}</Text>
              </TouchableOpacity>
              <View style={[styles.stepLine, { backgroundColor: getStepNum() > 1 ? '#375C53' : '#E0E0E0' }]} />
              <TouchableOpacity style={styles.stepItem} onPress={() => selectionType && setStep('master')} disabled={!selectionType || step === 'master'}>
                <StepDot num={2} />
                <Text style={[styles.stepLabel, { color: getStepNum() >= 2 ? '#375C53' : '#AAA' }]}>{tr.stepMaster}</Text>
              </TouchableOpacity>
              <View style={[styles.stepLine, { backgroundColor: getStepNum() > 2 ? '#375C53' : '#E0E0E0' }]} />
              <View style={styles.stepItem}>
                <StepDot num={3} />
                <Text style={[styles.stepLabel, { color: getStepNum() >= 3 ? '#375C53' : '#AAA' }]}>{tr.stepCategory}</Text>
              </View>
            </View>

            {/* STEP 1: Type */}
            {step === 'type' && (
              <View>
                <Text style={styles.stepTitle}>{tr.chooseQuizType}</Text>
                <Text style={styles.stepSub}>{tr.whatToPractice}</Text>
                <View style={styles.typeGrid}>
                  {[
                    { type: 'technical', emoji: '💻', label: tr.technical, desc: tr.technicalDesc, color: '#375C53', bg: '#E8F1EC' },
                    { type: 'non-technical', emoji: '📚', label: tr.nonTechnical, desc: tr.nonTechnicalDesc, color: '#D18431', bg: '#FEF4E3' },
                  ].map(t => (
                    <TouchableOpacity key={t.type} style={[styles.typeCard, { borderColor: t.color }]} activeOpacity={0.85} onPress={() => selectType(t.type)}>
                      <View style={[styles.typeIconBg, { backgroundColor: t.bg }]}>
                        <Text style={{ fontSize: 30 }}>{t.emoji}</Text>
                      </View>
                      <Text style={styles.typeLabel}>{t.label}</Text>
                      <Text style={styles.typeDesc}>{t.desc}</Text>
                      <View style={[styles.typeChip, { backgroundColor: t.color }]}>
                        <Text style={styles.typeChipText}>{tr.selectBtn}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* STEP 2: Master Category */}
            {step === 'master' && (
              <View>
                <View style={styles.stepHeader}>
                  <TouchableOpacity style={styles.backBtn} onPress={() => setStep('type')}>
                    <Text style={styles.backBtnText}>←</Text>
                  </TouchableOpacity>
                  <View>
                    <Text style={styles.stepTitle}>{tr.masterCategory}</Text>
                    <View style={styles.chip}>
                      <Text style={styles.chipText}>{selectionType === 'technical' ? '💻 ' + tr.technical : '📚 ' + tr.nonTechnical}</Text>
                    </View>
                  </View>
                </View>
                <Text style={styles.stepSub}>{tr.pickMaster}</Text>
                {masterLoading ? (
                  <View style={styles.loadBox}>
                    <ActivityIndicator size="large" color="#375C53" />
                    <Text style={styles.loadText}>{tr.loading}</Text>
                  </View>
                ) : masterCategories.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={{ fontSize: 48 }}>📭</Text>
                    <Text style={styles.emptyText}>{tr.noMasterFound}</Text>
                    <TouchableOpacity style={styles.backChip} onPress={() => setStep('type')}>
                      <Text style={styles.backChipText}>{tr.goBack}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.grid}>
                    {masterCategories.map((item, i) => {
                      const ci = i % COLORS.length;
                      return (
                        <TouchableOpacity key={item.id} style={[styles.masterCard, { borderColor: COLORS[ci] }]} activeOpacity={0.85} onPress={() => selectMaster(item)}>
                          <View style={[styles.masterIcon, { backgroundColor: BG_COLORS[ci] }]}>
                            <Text style={{ fontSize: 28 }}>{EMOJIS[ci]}</Text>
                          </View>
                          <Text style={styles.masterTitle} numberOfLines={2}>{item.title}</Text>
                          <Text style={styles.masterCount}>{item.categories_count ?? '—'} {tr.categories}</Text>
                          <View style={[styles.typeChip, { backgroundColor: COLORS[ci] }]}>
                            <Text style={styles.typeChipText}>{tr.selectBtn}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {/* STEP 3: Category */}
            {step === 'category' && (
              <View>
                <View style={styles.stepHeader}>
                  <TouchableOpacity style={styles.backBtn} onPress={() => setStep('master')}>
                    <Text style={styles.backBtnText}>←</Text>
                  </TouchableOpacity>
                  <View>
                    <Text style={styles.stepTitle}>{tr.chooseCategory}</Text>
                    <View style={styles.chip}>
                      <Text style={styles.chipText}>📁 {selectedMaster?.title}</Text>
                    </View>
                  </View>
                </View>
                <Text style={styles.stepSub}>{tr.selectCategory}</Text>
                {catLoading ? (
                  <View style={styles.loadBox}>
                    <ActivityIndicator size="large" color="#375C53" />
                    <Text style={styles.loadText}>{tr.loading}</Text>
                  </View>
                ) : categories.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={{ fontSize: 48 }}>📭</Text>
                    <Text style={styles.emptyText}>{tr.noCategoriesFound}</Text>
                    <TouchableOpacity style={styles.backChip} onPress={() => setStep('master')}>
                      <Text style={styles.backChipText}>{tr.goBack}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.grid}>
                    {categories.map(item => (
                      <TouchableOpacity
                        key={item.id}
                        style={[styles.catCard, { backgroundColor: item.bgColor, borderBottomColor: item.shadowColor }]}
                        activeOpacity={0.85}
                        onPress={() => selectCategory(item)}
                      >
                        <View style={styles.catIconWrap}>
                          {item.icon && item.icon.startsWith('http')
                            ? <Image source={{ uri: item.icon }} style={styles.catImg} />
                            : <Text style={{ fontSize: 26 }}>{item.icon || '🧠'}</Text>
                          }
                        </View>
                        <Text style={styles.catTitle} numberOfLines={2}>{item.title}</Text>
                        <View style={styles.startChip}>
                          <Text style={styles.startChipText}>{tr.startQuizBtn}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

          </View>

        </ScrollView>
        <BottomNavigation activeTab={activeTab} onTabChange={onTabChange} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F2EA' },
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 40 : 10, paddingBottom: 100 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  greetSub: { fontSize: 14, color: '#777', fontWeight: '500' },
  greetName: { fontSize: 26, fontWeight: '800', color: '#2C3440', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF', padding: 3, elevation: 4 },
  avatar: { width: '100%', height: '100%', borderRadius: 26, backgroundColor: '#E0E0E0' },

  langWrap: { zIndex: 1 },
  langBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 8, elevation: 3, gap: 4 },
  langBtnEmoji: { fontSize: 16 },
  langBtnLabel: { fontSize: 12, fontWeight: '800', color: '#375C53' },
  langBtnArrow: { fontSize: 9, color: '#888', marginLeft: 2 },

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, maxHeight: '75%' },
  modalHandle: { width: 40, height: 4, backgroundColor: '#DDD', borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1C243B', marginBottom: 12, textAlign: 'center' },
  modalSearch: { backgroundColor: '#F5F2EA', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#1C243B', marginBottom: 10, borderWidth: 1, borderColor: '#E0D9CC' },
  modalItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8, borderRadius: 12, gap: 12 },
  modalItemActive: { backgroundColor: '#E8F1EC' },
  modalItemEmoji: { fontSize: 22 },
  modalItemLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#2C3440' },
  modalItemLabelActive: { color: '#375C53', fontWeight: '800' },
  modalItemCheck: { fontSize: 16, color: '#375C53', fontWeight: '800' },
  statsCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF', borderRadius: 20, paddingVertical: 20, paddingHorizontal: 10, marginBottom: 24, elevation: 3 },
  statBox: { flex: 1, alignItems: 'center' },
  statIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  statVal: { fontSize: 18, fontWeight: '800', color: '#2C3440', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  statLabel: { fontSize: 11, color: '#888', fontWeight: '600', marginTop: 2, textTransform: 'uppercase' },
  statDiv: { width: 1, height: 40, backgroundColor: '#F0EBE1' },

  bannerContainer: { backgroundColor: '#375C53', borderRadius: 24, padding: 24, flexDirection: 'row', marginBottom: 24, overflow: 'hidden', elevation: 8 },
  bannerContent: { flex: 1, zIndex: 2 },
  bannerTag: { backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginBottom: 12 },
  bannerTagText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  bannerTitle: { fontSize: 20, fontWeight: '700', color: '#FFF', marginBottom: 4, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  bannerYellow: { color: '#FDE18B' },
  bannerGraphic: { position: 'absolute', right: -25, bottom: -15, width: 150, height: 150, opacity: 0.9, zIndex: 1 },

  rejoinCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#1C243B', borderRadius: 20, padding: 16, marginBottom: 20, elevation: 6 },
  rejoinLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rejoinTitle: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  rejoinSub: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  rejoinBtn: { backgroundColor: '#FDE18B', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  rejoinBtnText: { color: '#1A1D23', fontWeight: '700', fontSize: 13 },

  sectionHeader: { marginBottom: 16 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#2C3440', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },

  stepperCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, elevation: 4 },

  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  stepItem: { alignItems: 'center', gap: 6 },
  stepDot: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  stepDotText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  stepLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  stepLine: { flex: 1, height: 3, marginHorizontal: 8, borderRadius: 2, maxWidth: 60 },

  stepHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8, gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F5F2EA', justifyContent: 'center', alignItems: 'center' },
  backBtnText: { fontSize: 20, color: '#375C53', fontWeight: '700' },
  stepTitle: { fontSize: 18, fontWeight: '800', color: '#1C243B', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', marginBottom: 4 },
  stepSub: { fontSize: 12, color: '#888', fontWeight: '600', marginBottom: 20, textTransform: 'uppercase' },
  chip: { backgroundColor: '#E8F1EC', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, alignSelf: 'flex-start' },
  chipText: { fontSize: 12, color: '#375C53', fontWeight: '700' },

  typeGrid: { flexDirection: 'row', gap: 14 },
  typeCard: { flex: 1, alignItems: 'center', backgroundColor: '#F8F6F0', borderRadius: 20, padding: 20, borderWidth: 2 },
  typeIconBg: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  typeLabel: { fontSize: 16, fontWeight: '800', color: '#1C243B', textAlign: 'center', marginBottom: 4 },
  typeDesc: { fontSize: 12, color: '#888', textAlign: 'center', marginBottom: 14 },
  typeChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  typeChipText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 14 },
  masterCard: { width: '47%', alignItems: 'center', backgroundColor: '#F8F6F0', borderRadius: 20, padding: 16, borderWidth: 2, marginBottom: 8 },
  masterIcon: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  masterTitle: { fontSize: 14, fontWeight: '800', color: '#1C243B', textAlign: 'center', marginBottom: 4, minHeight: 36 },
  masterCount: { fontSize: 11, color: '#888', fontWeight: '600', textAlign: 'center' },

  catCard: { width: '47%', borderRadius: 20, padding: 18, alignItems: 'center', marginBottom: 8, borderBottomWidth: 5 },
  catIconWrap: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.5)', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  catImg: { width: 30, height: 30, resizeMode: 'contain' },
  catTitle: { fontSize: 14, fontWeight: '700', color: '#1C243B', textAlign: 'center', minHeight: 36 },
  startChip: { backgroundColor: '#375C53', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, marginTop: 10 },
  startChipText: { color: '#FFF', fontSize: 11, fontWeight: '700' },

  loadBox: { alignItems: 'center', paddingVertical: 50 },
  loadText: { marginTop: 12, color: '#888', fontSize: 14 },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#2C3440', marginTop: 12, marginBottom: 16 },
  backChip: { backgroundColor: '#E8E4D9', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 16 },
  backChipText: { color: '#375C53', fontSize: 13, fontWeight: '700' },

  jobCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, marginBottom: 20, elevation: 4 },
  jobCardTitle: { fontSize: 16, fontWeight: '800', color: '#1C243B', marginBottom: 4, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  jobCardSub: { fontSize: 12, color: '#888', fontWeight: '500', marginBottom: 14 },
  jobRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  jobInput: { flex: 1, backgroundColor: '#F5F2EA', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 13, color: '#1C243B', borderWidth: 1.5, borderColor: '#E0D9CC' },
  jobPlayBtn: { backgroundColor: '#375C53', paddingHorizontal: 18, paddingVertical: 13, borderRadius: 14 },
  jobPlayBtnDisabled: { opacity: 0.45 },
  jobPlayText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
});

export default Dashboard;
