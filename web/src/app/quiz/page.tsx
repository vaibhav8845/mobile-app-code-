'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, 
  Flame, 
  Star, 
  BookOpen, 
  Search, 
  ChevronRight, 
  ArrowLeft,
  LayoutGrid,
  Gamepad2,
  Wallet,
  User,
  Globe,
  Loader2
} from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { apiService } from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';
import GameModeSelection from '@/components/GameModeSelection';
import Matchmaking from '@/components/Matchmaking';
import MultiplayerModeSelection from '@/components/MultiplayerModeSelection';
import Lobby from '@/components/Lobby';
import LevelSelection from '@/components/LevelSelection';
import MatchFound from '@/components/MatchFound';
import { roomApi } from '@/services/quiz/roomApi';

const CAT_COLORS = [
  { bgColor: 'bg-[#FCE4B3]', borderColor: 'border-[#E6C687]', textColor: 'text-[#8B6E3D]' },
  { bgColor: 'bg-[#E0D4F5]', borderColor: 'border-[#C4B2DF]', textColor: 'text-[#6A5B95]' },
  { bgColor: 'bg-[#FDC4B4]', borderColor: 'border-[#E29E8A]', textColor: 'text-[#B45F48]' },
  { bgColor: 'bg-[#BDE0DE]', borderColor: 'border-[#9AC1BF]', textColor: 'text-[#375C53]' },
];

export default function QuizDashboard() {
  const { tr, language, setLanguage } = useLang();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);
  
  const [step, setStep] = useState<'type' | 'master' | 'category' | 'difficulty' | 'mode' | 'matchmaking_selection' | 'matchmaking' | 'lobby'>('type');
  const [selectionType, setSelectionType] = useState<string>('');
  const [masterCategories, setMasterCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMaster, setSelectedMaster] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [selectedLevel, setSelectedLevel] = useState<string>('easy');
  const [categories, setCategories] = useState<any[]>([]);
  const [jobUrl, setJobUrl] = useState('');
  const [roomData, setRoomData] = useState<any>(null);
  const [showVS, setShowVS] = useState(false);
  const [matchInfo, setMatchInfo] = useState<any>(null);

  const selectType = async (type: string) => {
    setSelectionType(type);
    setLoading(true);
    setStep('master');
    try {
      const res = await apiService.getMasterCategories(type, language);
      setMasterCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectMaster = async (master: any) => {
    setSelectedMaster(master);
    setLoading(true);
    setStep('category');
    try {
      const res = await apiService.getCategoriesByMasterCategory(master.id, language);
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectCategory = (category: any) => {
    setSelectedCategory(category);
    setStep('difficulty');
  };

  const selectLevel = (level: string) => {
    setSelectedLevel(level);
    setStep('mode');
  };

  const handleModeSelect = (mode: 'single' | 'room') => {
    if (mode === 'single') {
      router.push(`/quiz/play?categoryId=${selectedCategory.id}&categoryName=${encodeURIComponent(selectedCategory.title || selectedCategory.name)}&type=${selectionType}&level=${selectedLevel}`);
    } else {
      setStep('matchmaking_selection');
    }
  };

  const handleMatchFound = (matchData: any) => {
    setMatchInfo(matchData);
    setShowVS(true);
  };

  const handleVSComplete = () => {
    setShowVS(false);
    router.push(`/quiz/play/multiplayer?gameId=${matchInfo.gameId}&opponentName=${encodeURIComponent(matchInfo.opponent.name)}&isBot=${matchInfo.isBot}`);
  };

  const handleRoomReady = (room: any) => {
    setRoomData(room);
    setStep('lobby');
  };

  return (
    <div className="min-h-screen bg-background-app pb-32">
      {/* Header */}
      <header className="px-6 lg:px-12 pt-10 pb-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{tr.goodDay}</p>
          <h1 className="text-3xl font-black text-secondary italic leading-none">{user?.name || 'Player'}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 bg-white px-3 py-2 rounded-2xl shadow-sm border border-gray-100">
            <Globe className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-black text-primary tracking-widest uppercase">EN</span>
          </button>
          <div className="w-12 h-12 rounded-full bg-white p-1 shadow-lg border-2 border-primary overflow-hidden transition-transform hover:scale-105 active:scale-95">
            <img 
              src={user?.profile_image || "https://cdn-icons-png.flaticon.com/512/4140/4140048.png"} 
              alt="Profile" 
              className="w-full h-full rounded-full object-cover"
            />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-2 bg-white p-6 rounded-[2rem] shadow-sm border border-gray-50">
          {[
            { icon: BookOpen, value: '24', label: tr.quizzes, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { icon: Trophy, value: '850', label: tr.best, color: 'text-orange-600', bg: 'bg-orange-50' },
            { icon: Flame, value: '5', label: tr.streak, color: 'text-red-600', bg: 'bg-red-50' },
            { icon: Star, value: '350', label: 'PTS', color: 'text-blue-600', bg: 'bg-blue-50' },
          ].map((stat, i) => (
            <React.Fragment key={i}>
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 ${stat.bg} rounded-2xl flex items-center justify-center mb-2 shadow-sm`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <span className="text-lg font-black text-secondary leading-none italic">{stat.value}</span>
                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">{stat.label}</span>
              </div>
              {i < 3 && <div className="w-[1px] h-10 bg-gray-100 self-center" />}
            </React.Fragment>
          ))}
        </div>

        {/* Daily Challenge Banner */}
        <div className="relative overflow-hidden bg-primary p-7 rounded-[2rem] text-white shadow-xl shadow-primary/20">
          <div className="relative z-10 space-y-3">
            <div className="bg-white/15 backdrop-blur-sm self-start px-3 py-1.5 rounded-xl inline-block border border-white/10">
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                {tr.dailyChallenge}
              </span>
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-black italic leading-tight uppercase tracking-tight">
                {tr.complete10} <span className="text-[#FDE18B]">{tr.quizzes10}</span>
              </h2>
              <h2 className="text-2xl font-black italic leading-tight uppercase tracking-tight">
                {tr.get1Credit} <span className="text-[#FDE18B]">{tr.credit1}</span>
              </h2>
            </div>
          </div>
          <img 
            src="https://cdn-icons-png.flaticon.com/512/5701/5701254.png" 
            className="absolute -right-4 -bottom-4 w-40 h-40 opacity-40 rotate-12"
            alt="Graphic"
          />
        </div>

        {/* Stepper Card */}
        <section className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 overflow-hidden">
          {/* Stepper Header */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {[
              { id: 'type', label: tr.stepType },
              { id: 'master', label: tr.stepMaster },
              { id: 'category', label: tr.stepCategory },
              { id: 'difficulty', label: tr.selectDifficulty },
              { id: 'mode', label: tr.stepMode },
              { id: 'matchmaking', label: tr.multiplayer },
            ].map((s, i) => {
              const isPast = 
                (step === 'master' && s.id === 'type') || 
                (step === 'category' && (s.id === 'type' || s.id === 'master')) ||
                (step === 'difficulty' && (s.id === 'type' || s.id === 'master' || s.id === 'category')) ||
                (step === 'mode' && (s.id === 'type' || s.id === 'master' || s.id === 'category' || s.id === 'difficulty')) ||
                ((step === 'matchmaking_selection' || step === 'matchmaking' || step === 'lobby') && (s.id !== 'matchmaking'));
              
              const isActive = step === s.id || (s.id === 'matchmaking' && (step === 'matchmaking_selection' || step === 'lobby'));
              
              return (
                <React.Fragment key={s.id}>
                  <div className="flex flex-col items-center gap-2 min-w-[60px]">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black transition-all duration-500 shadow-lg ${
                      isActive || isPast ? 'bg-primary text-white scale-110' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {isPast ? '✓' : i + 1}
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-[0.2em] transition-colors text-center ${
                      isActive ? 'text-primary' : 'text-gray-400'
                    }`}>{s.label}</span>
                  </div>
                  {i < 5 && (
                    <div className="flex-1 h-1 bg-gray-100 rounded-full mx-1 overflow-hidden">
                      <motion.div 
                        initial={{ width: '0%' }}
                        animate={{ width: isPast || (isActive && i === 0) ? '100%' : '0%' }}
                        className="h-full bg-primary"
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {step === 'type' && (
              <motion.div 
                key="step-type"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-secondary italic tracking-tight uppercase leading-none">{tr.chooseQuizType}</h3>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{tr.whatToPractice}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: 'technical', label: tr.technical, desc: tr.technicalDesc, icon: '💻', bg: 'bg-[#F8F6F0]', chip: 'bg-emerald-600' },
                    { id: 'non-technical', label: tr.nonTechnical, desc: tr.nonTechnicalDesc, icon: '📚', bg: 'bg-[#F8F6F0]', chip: 'bg-orange-600' },
                  ].map((t) => (
                    <button 
                      key={t.id}
                      onClick={() => selectType(t.id)}
                      className={`flex flex-col items-center p-6 rounded-[2rem] ${t.bg} border-2 border-transparent hover:border-primary transition-all active:scale-95 group relative overflow-hidden`}
                    >
                      <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform">
                        <span className="text-3xl">{t.icon}</span>
                      </div>
                      <span className="text-lg font-black text-secondary mb-1 italic uppercase tracking-tighter leading-none">{t.label}</span>
                      <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest text-center leading-tight mb-5">{t.desc}</p>
                      <div className={`${t.chip} text-white px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-black/10`}>
                        {tr.selectBtn}
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 'master' && (
              <motion.div 
                key="step-master"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-4">
                  <button onClick={() => setStep('type')} className="w-10 h-10 bg-background-input rounded-full flex items-center justify-center transition-transform active:scale-90 shadow-sm border border-gray-100">
                    <ArrowLeft className="w-5 h-5 text-primary" />
                  </button>
                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-secondary italic tracking-tight uppercase leading-none">{tr.masterCategory}</h3>
                    <div className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest inline-block leading-none">
                      {selectionType === 'technical' ? '💻 ' + tr.technical : '📚 ' + tr.nonTechnical}
                    </div>
                  </div>
                </div>
                
                {loading ? (
                   <div className="py-24 flex flex-col items-center gap-4">
                     <Loader2 className="w-10 h-10 text-primary animate-spin" />
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">{tr.loading}</p>
                   </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                    {masterCategories.map((item, i) => (
                      <button 
                        key={item.id}
                        onClick={() => selectMaster(item)}
                        className="flex flex-col items-center p-5 rounded-[2rem] bg-[#F8F6F0] border-2 border-transparent hover:border-primary transition-all active:scale-95 group"
                      >
                        <div className="w-14 h-14 bg-white rounded-[1.25rem] flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform">
                          <span className="text-2xl">📁</span>
                        </div>
                        <h4 className="font-black text-secondary text-sm mb-1 italic text-center leading-tight line-clamp-2 min-h-[2.5rem] uppercase tracking-tighter">
                          {item.title || item.name}
                        </h4>
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-4">
                          {item.categories_count || 0} {tr.categories}
                        </span>
                        <div className="bg-primary text-white w-full py-3 rounded-[1.25rem] text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary/10">
                          {tr.selectBtn}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {step === 'category' && (
              <motion.div 
                key="step-category"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-4">
                  <button onClick={() => setStep('master')} className="w-10 h-10 bg-background-input rounded-full flex items-center justify-center transition-transform active:scale-90 shadow-sm border border-gray-100">
                    <ArrowLeft className="w-5 h-5 text-primary" />
                  </button>
                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-secondary italic tracking-tight uppercase leading-none">{tr.chooseCategory}</h3>
                    <div className="bg-primary/10 text-primary px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest inline-block leading-none">
                      📁 {selectedMaster?.title || selectedMaster?.name}
                    </div>
                  </div>
                </div>

                {loading ? (
                   <div className="py-24 flex flex-col items-center gap-4">
                     <Loader2 className="w-10 h-10 text-primary animate-spin" />
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">{tr.loading}</p>
                   </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                    {categories.map((item, i) => {
                      const colorSet = CAT_COLORS[i % CAT_COLORS.length];
                      return (
                        <button 
                          key={item.id}
                          onClick={() => selectCategory(item)}
                          className={`${colorSet.bgColor} ${colorSet.borderColor} border-b-[6px] p-6 rounded-[2rem] flex flex-col items-center transition-all active:translate-y-1 active:border-b-2 hover:scale-[1.02] relative overflow-hidden`}
                        >
                          <div className="w-14 h-14 bg-white/50 backdrop-blur-sm rounded-full flex items-center justify-center mb-4 shadow-sm">
                            <span className="text-2xl">{item.icon || '🧠'}</span>
                          </div>
                          <h4 className="font-black text-secondary text-sm text-center italic mb-5 leading-tight line-clamp-2 min-h-[2.5rem] uppercase tracking-tighter">
                            {item.title || item.name}
                          </h4>
                          <div className="bg-primary text-white px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20">
                            {tr.startQuizBtn}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}
            {step === 'difficulty' && (
              <motion.div
                key="step-difficulty"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <LevelSelection 
                  category={selectedCategory}
                  onLevelSelect={selectLevel}
                  onBack={() => setStep('category')}
                />
              </motion.div>
            )}

            {step === 'mode' && (
              <motion.div
                key="step-mode"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="flex items-center gap-4 mb-6">
                  <button onClick={() => setStep('category')} className="w-10 h-10 bg-background-input rounded-full flex items-center justify-center transition-transform active:scale-90 shadow-sm border border-gray-100">
                    <ArrowLeft className="w-5 h-5 text-primary" />
                  </button>
                  <h3 className="text-xl font-black text-secondary italic tracking-tight uppercase leading-none">{tr.selectMode}</h3>
                </div>
                <GameModeSelection 
                  category={selectedCategory} 
                  onModeSelect={handleModeSelect}
                  onBack={() => setStep('category')}
                />
              </motion.div>
            )}

            {step === 'matchmaking_selection' && (
              <motion.div
                key="step-matchmaking-selection"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <MultiplayerModeSelection 
                  category={selectedCategory}
                  language={language}
                  onPublicMatch={() => setStep('matchmaking')}
                  onRoomReady={handleRoomReady}
                  onBack={() => setStep('mode')}
                />
              </motion.div>
            )}

            {step === 'matchmaking' && (
              <motion.div
                key="step-matchmaking"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Matchmaking 
                  category={selectedCategory}
                  userId={user?.id.toString() || ''}
                  onMatchFound={handleMatchFound}
                  onBack={() => setStep('matchmaking_selection')}
                />
              </motion.div>
            )}

            {step === 'lobby' && roomData && (
              <motion.div
                key="step-lobby"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Lobby 
                  room={roomData}
                  userId={user?.id.toString() || ''}
                  onGameStart={(room) => {
                    router.push(`/quiz/play/multiplayer?roomCode=${room.code}&isRoom=true`);
                  }}
                  onBack={() => setStep('matchmaking_selection')}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <AnimatePresence>
          {showVS && matchInfo && (
            <MatchFound 
              player1={{ name: user?.name || 'Player' }}
              player2={matchInfo.opponent}
              onCountdownComplete={handleVSComplete}
            />
          )}
        </AnimatePresence>

        {/* Job Practice Section */}
        <section className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100">
          <div className="space-y-1 mb-6">
            <h3 className="text-xl font-black text-secondary italic uppercase tracking-tight leading-none">{tr.jobPractice}</h3>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{tr.jobSub}</p>
          </div>
          <div className="flex gap-3">
            <input 
              type="text" 
              placeholder={tr.jobPlaceholder}
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              className="flex-1 bg-background-input border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold placeholder:text-gray-300 focus:border-primary focus:outline-none transition-all"
            />
            <button 
              disabled={!jobUrl.trim()}
              className="bg-primary text-white px-8 py-4 rounded-2xl font-black text-sm italic shadow-xl shadow-primary/20 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100"
            >
              {tr.play}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
