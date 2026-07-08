import React, {useState, useEffect, useCallback} from 'react';
import {View, BackHandler, Alert, Linking, Text, TouchableOpacity, StyleSheet} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useAppSelector} from '../store/hooks';
import {RootStackParamList} from '../types';

import OnboardingSlider from './quiz/OnboardingSlider';
import SplashScreen from './quiz/SplashScreen';
import Dashboard from './quiz/Dashboard';
import CategoriesScreen from './quiz/CategoriesScreen';
import CategoriesListScreen from './quiz/CategoriesListScreen';
import LeaderboardScreen from './quiz/LeaderboardScreen';
import ProfileScreen from './quiz/ProfileScreen';
import EditProfileScreen from './quiz/EditProfileScreen';
import GameModeSelectionScreen from './quiz/GameModeSelectionScreen';
import MultiplayerScreen from './quiz/MultiplayerScreen';
import QuestionScreen from './quiz/QuestionScreen';
import QuizCompleteScreen from './quiz/QuizCompleteScreen';
import GameModeScreen from './quiz/GameModeScreen';
import RoomLobbyScreen from './quiz/RoomLobbyScreen';
import RoomGameScreen from './quiz/RoomGameScreen';
import FinalResultScreen from './quiz/FinalResultScreen';
import TypeSelectionScreen from './quiz/TypeSelectionScreen';
import LevelSelectScreen from './quiz/LevelSelectScreen';
import LanguageSelectScreen from './quiz/LanguageSelectScreen';
import {LanguageProvider} from './quiz/LanguageContext';
import {roomApi} from '../services/quiz/roomApi';

const ROOT_SCREENS = new Set(['dashboard']);
const BLOCKED_SCREENS = new Set(['roomGame']);

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const QuizScreen = () => {
  const navigation = useNavigation<NavProp>();
  const {user} = useAppSelector(state => state.auth);

  const [ready, setReady] = useState(false);
  const [stack, setStack] = useState<string[]>(['dashboard']);
  const [activeTab, setActiveTab] = useState('home');
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [selectedType, setSelectedType] = useState<string>('technical');
  const [quizScore, setQuizScore] = useState({score: 0, total: 0});
  const [currentRoom, setCurrentRoom] = useState<any>(null);
  const [finalLeaderboard, setFinalLeaderboard] = useState<any[]>([]);
  const [finalWinners, setFinalWinners] = useState<any[]>([]);
  const [isTie, setIsTie] = useState(false);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string>('medium');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('english');

  const currentScreen = stack[stack.length - 1];
  const push = useCallback((s: string) => setStack(p => [...p, s]), []);
  const replace = useCallback((s: string) => setStack(p => [...p.slice(0, -1), s]), []);
  const goBack = useCallback(() => {
    if (stack.length <= 1) {
      navigation.goBack();
    } else {
      setStack(p => p.slice(0, -1));
    }
  }, [stack, navigation]);
  const resetTo = useCallback((s: string) => setStack([s]), []);

  // ✅ STRICT quiz credit check — quiz_game > 0 hona chahiye
  const checkQuizCredit = useCallback(() => {
    const quizLimit = user ? (Number(user.quiz_game) || 0) : 0;
    if (quizLimit <= 0) {
      Alert.alert(
        'No Quiz Credits',
        'You have no Quiz Game credits left. Please upgrade your plan to continue.',
        [
          {text: 'Cancel', style: 'cancel'},
          {text: 'View Plans', onPress: () => navigation.navigate('MainTabs', {screen: 'Subscription'})}
        ]
      );
      return false;
    }
    return true;
  }, [user, navigation]);

  // Also update dashboard banner condition — show when quiz_game=0 (regardless of credits)
  const quizGameCount = user ? (Number(user.quiz_game) || 0) : 0;

  // Auto login/register on QuizApp backend using main app user's name
  useEffect(() => {
    const syncToken = async () => {
      try {
        if (user?.name) {
          const res = await fetch('https://adminquiz.interviewaxis.com/api/login-or-register', {
            method: 'POST',
            headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
            body: JSON.stringify({name: user.name}),
          });
          const data = await res.json();
          if (data?.token) {
            await AsyncStorage.setItem('token', data.token);
            await AsyncStorage.setItem('user', JSON.stringify(data.user));
            if (data.user?.id) {
              await AsyncStorage.setItem('userId', String(data.user.id));
            }
          }
        }
      } catch (e) {
      }
      const savedType = await AsyncStorage.getItem('selectedType');
      if (savedType) setSelectedType(savedType);
      const savedLang = await AsyncStorage.getItem('selectedLanguage');
      if (savedLang) setSelectedLanguage(savedLang);
      setReady(true);
    };
    syncToken();
  }, [user]);

  // Deep link handler — room + custom quiz
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      // Room deep link: interviewaxis://room/CODE or /join/CODE
      const roomMatch = url.match(/(?:interviewaxis:\/\/room\/|adminquiz\.interviewaxis\.com\/join\/)([A-Z0-9]+)/i);
      if (roomMatch?.[1]) {
        const code = roomMatch[1].toUpperCase();
        try {
          const res = await roomApi.join(code);
          if (res.error) throw new Error(res.error);
          const room = res?.room ?? res;
          if (room?.code) {
            setCurrentRoom(room);
            setStack(['dashboard', 'roomLobby']);
          }
        } catch (e: any) {
          Alert.alert('Error', e.message || 'Room not found');
        }
        return;
      }

      // Custom quiz deep link: interviewaxis://quiz?category=...&type=...&level=...
      // or https://adminquiz.interviewaxis.com/quiz/custom?category=...&type=...&level=...
      const isQuizLink =
        url.includes('interviewaxis://quiz') ||
        url.includes('/quiz/custom');

      if (isQuizLink) {
        const params = new URLSearchParams(url.includes('?') ? url.split('?')[1] : '');
        const category = decodeURIComponent(params.get('category') ?? '');
        const type     = decodeURIComponent(params.get('type') ?? 'technical');
        const level    = decodeURIComponent(params.get('level') ?? 'medium');
        const language = decodeURIComponent(params.get('language') ?? 'english');

        if (!category) return;

        setSelectedCategory({ name: category, type });
        setSelectedType(type);
        setSelectedLevel(level);
        setSelectedLanguage(language);
        setStack(['dashboard', 'question']);
      }
    };

    Linking.getInitialURL().then(url => { if (url) handleDeepLink(url); });
    const sub = Linking.addEventListener('url', ({ url }) => handleDeepLink(url));
    return () => sub.remove();
  }, []);

  // Hardware back button
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (BLOCKED_SCREENS.has(currentScreen)) return false;
      if (stack.length <= 1 || ROOT_SCREENS.has(currentScreen)) {
        navigation.goBack();
        return true;
      }
      goBack();
      return true;
    });
    return () => handler.remove();
  }, [currentScreen, stack.length, goBack, navigation]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    const map: Record<string, string> = {
      home: 'dashboard',
      categories: 'typeSelectionForCategories',
      typeSelectionForCategories: 'typeSelectionForCategories',
      categoriesList: 'categoriesList',
      leaderboard: 'leaderboard',
      profile: 'profile',
    };
    if (map[tab]) resetTo(map[tab]);
  };

  if (!ready) return <View style={{flex: 1, backgroundColor: '#F5F2EA'}} />;

  const s = currentScreen;

  return (
    <LanguageProvider language={selectedLanguage as any} key={selectedLanguage}>
      <View style={{flex: 1}}>
      {s === 'onboarding' && (
        <OnboardingSlider onFinish={() => replace('dashboard')} />
      )}
      {s === 'splash' && (
        <SplashScreen onNavigate={() => replace('dashboard')} />
      )}
      {s === 'dashboard' && (
        <View style={{flex: 1}}>
          <Dashboard
          activeTab={activeTab}
          onTabChange={handleTabChange}
          selectedType={selectedType}
          selectedLanguage={selectedLanguage}
          onLanguageChange={async (lang: string) => {
            setSelectedLanguage(lang);
            await AsyncStorage.setItem('selectedLanguage', lang);
          }}
          onCategoryClick={async (category: any) => {
            if (!checkQuizCredit()) return;
            setSelectedCategory({...category, type: selectedType});
            push('gameModeSelection');
          }}
          onTypeChange={() => push('typeSelectionForCategories')}
          onNoMasterCategory={() => resetTo('typeSelectionForCategories')}
          onProfileClick={() => {setActiveTab('profile'); push('profile');}}
          activeRoomCode={activeRoomCode}
          onJobUrlPlay={(url: string) => {
            if (!checkQuizCredit()) return;
            setSelectedCategory({ name: url, type: 'job_url', isJobUrl: true, jobTitle: '' });
            push('levelSelect');
          }}
          onRejoinGame={async () => {
            if (!activeRoomCode) return;
            try {
              const state = await roomApi.state(activeRoomCode);
              if (state?.status === 'active' && !state?.error) {
                await roomApi.reconnect(activeRoomCode);
                setCurrentRoom(state);
                push('roomGame');
              } else {
                await AsyncStorage.removeItem('activeRoomCode');
                setActiveRoomCode(null);
              }
            } catch (_) {
              await AsyncStorage.removeItem('activeRoomCode');
              setActiveRoomCode(null);
            }
          }}
        />
        </View>
      )}
      {s === 'typeSelectionForCategories' && (
        <TypeSelectionScreen
          onBack={stack[stack.length - 2] === 'dashboard' ? goBack : undefined}
          onSelect={(type: string) => {setSelectedType(type); push('categories');}}
        />
      )}
      {s === 'categories' && (
        <CategoriesScreen
          activeTab={activeTab}
          onTabChange={(tab: string) => {
            if (tab === 'typeSelectionForCategories') push('typeSelectionForCategories');
            else handleTabChange(tab);
          }}
          selectedType={selectedType}
          onCategoryClick={(category: any) => {
            if (!checkQuizCredit()) return;
            setSelectedCategory({...category, type: selectedType});
            push('gameModeSelection');
          }}
        />
      )}
      {s === 'gameModeSelection' && (
        <GameModeSelectionScreen
          category={selectedCategory}
          onModeSelect={(mode: string) => {
            if (mode === 'single') push('levelSelect');
            else if (mode === 'room') push('roomMode');
            else push('multiplayer');
          }}
          onBack={goBack}
        />
      )}
      {s === 'multiplayer' && (
        <MultiplayerScreen category={selectedCategory} onBack={goBack} />
      )}
      {s === 'roomMode' && (
        <GameModeScreen
          category={selectedCategory}
          onRoomReady={(room: any) => {setCurrentRoom(room); replace('roomLobby');}}
          onBack={goBack}
        />
      )}
      {s === 'roomLobby' && currentRoom && (
        <RoomLobbyScreen
          key={currentRoom.code}
          room={currentRoom}
          onGameStart={(room: any) => {setCurrentRoom(room); replace('roomGame');}}
          onBack={goBack}
        />
      )}
      {s === 'roomGame' && currentRoom && (
        <RoomGameScreen
          key={currentRoom.code}
          room={currentRoom}
          onGameEnd={(result: any) => {
            setActiveRoomCode(null);
            setFinalLeaderboard(result.leaderboard ?? result);
            setFinalWinners(result.winners ?? []);
            setIsTie(result.is_tie ?? false);
            replace('finalResult');
          }}
          onBack={async () => {
            const code = await AsyncStorage.getItem('activeRoomCode');
            if (code) setActiveRoomCode(code);
            goBack();
          }}
        />
      )}
      {s === 'finalResult' && (
        <FinalResultScreen
          leaderboard={finalLeaderboard}
          winners={finalWinners}
          isTie={isTie}
          onHome={() => resetTo('dashboard')}
          onPlayAgain={() => replace('roomMode')}
        />
      )}
      {s === 'categoriesList' && (
        <CategoriesListScreen
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onCategoryClick={(category: any) => {
            if (!checkQuizCredit()) return;
            setSelectedCategory({...category, type: selectedType});
            push('gameModeSelection');
          }}
        />
      )}
      {s === 'leaderboard' && (
        <LeaderboardScreen activeTab={activeTab} onTabChange={handleTabChange} />
      )}
      {s === 'profile' && (
        <ProfileScreen
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onLogout={() => navigation.goBack()}
          onEditProfile={() => push('editProfile')}
        />
      )}
      {s === 'editProfile' && (
        <EditProfileScreen onBack={goBack} onSave={goBack} />
      )}
      {s === 'levelSelect' && (
        <LevelSelectScreen
          category={selectedCategory}
          onLevelSelect={(level: string) => { 
            setSelectedLevel(level); 
            // Skip language selection and go directly to question screen
            // Use the already selected language from dashboard
            push('question'); 
          }}
          onBack={goBack}
        />
      )}
      {/* Language selection screen - kept for potential future use but skipped in main flow */}
      {s === 'languageSelect' && (
        <LanguageSelectScreen
          category={selectedCategory}
          selectedLanguage={selectedLanguage}
          onLanguageSelect={async (language: string) => {
            setSelectedLanguage(language);
            await AsyncStorage.setItem('selectedLanguage', language);
            push('question');
          }}
          onBack={goBack}
        />
      )}
      {s === 'question' && (
        <QuestionScreen
          category={selectedCategory}
          level={selectedLevel}
          language={selectedLanguage}
          onBack={goBack}
          onNext={(score: number, total: number) => {
            setQuizScore({score, total});
            replace('complete');
          }}
        />
      )}
      {s === 'complete' && (
        <QuizCompleteScreen
          score={quizScore.score}
          total={quizScore.total}
          onHome={() => {
            // Navigate to main HomeScreen after quiz completion
            navigation.navigate('MainTabs', {screen: 'Home'});
          }}
          onLeaderboard={() => {setActiveTab('leaderboard'); resetTo('leaderboard');}}
        />
      )}
      </View>
    </LanguageProvider>
  );
};

export default QuizScreen;

const quizStyles = StyleSheet.create({
  lockedBanner: {
    backgroundColor: '#FFF3CD',
    borderRadius: 12,
    padding: 12,
    margin: 16,
    marginTop: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FFC107',
    elevation: 4,
  },
  lockedIcon: {fontSize: 20},
  lockedText: {flex: 1, fontSize: 13, fontWeight: '600', color: '#7B5800'},
  upgradeBtn: {
    backgroundColor: '#FF8C00',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  upgradeBtnText: {color: '#fff', fontSize: 11, fontWeight: '700'},
});
