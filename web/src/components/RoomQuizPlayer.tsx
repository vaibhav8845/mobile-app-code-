'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Timer, ArrowLeft, Loader2, Crown, Users, CheckCircle2, XCircle } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLang } from '@/context/LanguageContext';
import { useAppSelector } from '@/store/hooks';
import { roomApi } from '@/services/quiz/roomApi';
import roomWebSocket from '@/services/quiz/roomWebSocket';

export default function RoomQuizPlayer() {
  const { tr } = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAppSelector((state) => state.auth);
  
  const roomCode = searchParams.get('roomCode');
  const [room, setRoom] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFinished, setIsFinished] = useState(false);
  const [finalResult, setFinalResult] = useState<any>(null);

  const timerRef = useRef<any>(null);
  const isHost = room && String(room.host_id) === String(user?.id);

  useEffect(() => {
    if (!roomCode) {
      router.push('/quiz');
      return;
    }

    const initRoom = async () => {
      try {
        const state = await roomApi.state(roomCode);
        if (state.error) throw new Error(state.error);
        
        setRoom(state.room || state);
        setLeaderboard(state.leaderboard || []);
        
        if (state.questions) {
          const formatted = state.questions.map((q: any) => ({
            id: q.question.id,
            text: q.question.question,
            options: q.question.options.map((o: any) => o.option_text),
            correct: parseInt(q.question.correct_option)
          }));
          setQuestions(formatted);
          setCurrentIndex(state.current_question_index || 0);
          setTimeLeft(state.question_time_left || 15);
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Room init failed:', err);
        router.push('/quiz');
      }
    };

    initRoom();

    // Connect WebSocket
    roomWebSocket.connect(roomCode, (event, data) => {
      console.log('📡 Game Event:', event, data);
      
      if (event === 'room.updated') {
        if (data.leaderboard) setLeaderboard(data.leaderboard);
        
        const type = data.event || data.type;
        if (type === 'question_started') {
          handleNewQuestion(data);
        } else if (type === 'game_finished') {
          handleGameFinished(data);
        } else if (type === 'all_answered') {
          // Everyone answered, show results
          setAnswered(true);
          setShowResult(true);
        }
      }
    });

    return () => roomWebSocket.disconnect();
  }, [roomCode]);

  // Timer logic
  useEffect(() => {
    if (loading || isFinished || answered) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [loading, isFinished, answered, currentIndex]);

  const handleNewQuestion = (data: any) => {
    setCurrentIndex(data.question_index);
    setSelected(null);
    setAnswered(false);
    setShowResult(false);
    setTimeLeft(15);
    if (data.question) {
      const newQ = {
        id: data.question.id,
        text: data.question.question,
        options: data.question.options.map((o: any) => o.option_text),
        correct: parseInt(data.question.correct_option)
      };
      setQuestions(prev => {
        const updated = [...prev];
        updated[data.question_index] = newQ;
        return updated;
      });
    }
  };

  const handleTimeUp = () => {
    if (!answered) {
      setAnswered(true);
      setShowResult(true);
      setIsCorrect(false);
    }
  };

  const handleGameFinished = (data: any) => {
    setIsFinished(true);
    setFinalResult(data);
  };

  const handleSelect = async (index: number) => {
    if (answered || !roomCode) return;
    
    setAnswered(true);
    setSelected(index);
    
    const correct = questions[currentIndex].correct;
    const correct_ = index === correct;
    setIsCorrect(correct_);
    setShowResult(true);

    try {
      await roomApi.answer(roomCode, questions[currentIndex].id, index);
    } catch (err) {
      console.error('Failed to submit answer:', err);
    }
  };

  const handleNextQuestion = async () => {
    if (!isHost || !roomCode) return;
    try {
      await roomApi.nextQuestion(roomCode);
    } catch (err) {
      console.error('Failed to advance question:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background-app flex flex-col items-center justify-center p-6 text-center">
        <div className="w-24 h-24 bg-white rounded-[2rem] shadow-xl flex items-center justify-center mb-6">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
        <h2 className="text-2xl font-black text-secondary italic uppercase tracking-tight leading-none mb-2 italic">Syncing Arena...</h2>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Connecting with other players</p>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="min-h-screen bg-background-app p-6 flex flex-col items-center">
        <div className="w-full max-w-xl space-y-8">
           <div className="text-center space-y-2 py-8">
              <div className="inline-block bg-yellow-100 text-yellow-700 px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-widest">
                🏆 BATTLE CONCLUDED
              </div>
              <h2 className="text-4xl font-black text-secondary italic uppercase tracking-tighter leading-none">Final Standings</h2>
           </div>

           <div className="bg-white rounded-[3rem] overflow-hidden shadow-2xl shadow-primary/5 border border-gray-50">
              {leaderboard.sort((a, b) => b.score - a.score).map((player, idx) => (
                <div key={player.user_id} className={`p-6 flex items-center gap-4 ${idx < 3 ? 'bg-yellow-50/30' : ''} ${idx !== leaderboard.length - 1 ? 'border-b border-gray-50' : ''}`}>
                  <div className="w-10 text-xl font-black text-secondary italic">{idx + 1}</div>
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 overflow-hidden border-2 border-white shadow-sm">
                    <img src={player.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.name}`} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-black text-secondary uppercase italic tracking-tight">{player.name}</h4>
                    {String(player.user_id) === String(user?.id) && <span className="text-[8px] font-black text-primary uppercase tracking-widest">Your Result</span>}
                  </div>
                  <div className="text-2xl font-black text-primary italic">{player.score}</div>
                </div>
              ))}
           </div>

           <button 
             onClick={() => router.push('/quiz')}
             className="w-full py-5 bg-secondary text-white rounded-3xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all"
           >
             Return Home
           </button>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  if (!currentQ) return null;

  return (
    <div className="min-h-screen bg-background-app pb-24">
      {/* Header */}
      <header className="px-6 pt-10 pb-6 flex justify-between items-center max-w-4xl mx-auto">
        <button onClick={() => router.push('/quiz')} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-primary" />
        </button>
        <div className="bg-white px-4 py-2 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-2">
          <Timer className={`w-4 h-4 ${timeLeft <= 5 ? 'text-red-500 animate-pulse' : 'text-primary'}`} />
          <span className={`text-sm font-black italic ${timeLeft <= 5 ? 'text-red-500' : 'text-secondary'}`}>
            00:{timeLeft.toString().padStart(2, '0')}
          </span>
        </div>
        <div className="bg-primary/10 text-primary px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest">
           Question {currentIndex + 1}/{questions.length || 10}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 space-y-8">
        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: '100%' }}
            animate={{ width: `${(timeLeft / 15) * 100}%` }}
            transition={{ duration: 1, ease: "linear" }}
            className={`h-full ${timeLeft <= 5 ? 'bg-red-500' : 'bg-primary'}`}
          />
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-[3rem] p-10 shadow-2xl shadow-primary/5 border border-gray-50 relative overflow-hidden">
          <h2 className="text-2xl md:text-3xl font-black text-secondary italic uppercase tracking-tight leading-tight mb-10 relative z-10">
             {currentQ.text}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
            {currentQ.options.map((option: string, idx: number) => {
              const isCorrectOpt = idx === currentQ.correct;
              const isSelected = selected === idx;
              
              let variant = 'default';
              if (showResult) {
                if (isCorrectOpt) variant = 'correct';
                else if (isSelected) variant = 'wrong';
              } else if (isSelected) {
                variant = 'selected';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelect(idx)}
                  disabled={answered}
                  className={`p-6 rounded-[2rem] text-left transition-all relative group overflow-hidden ${
                    variant === 'correct' ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' :
                    variant === 'wrong' ? 'bg-rose-500 text-white shadow-xl shadow-rose-200' :
                    variant === 'selected' ? 'bg-primary text-white shadow-xl shadow-primary/20' :
                    'bg-gray-50 text-secondary hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black uppercase ${
                      variant === 'default' ? 'bg-white text-gray-400' : 'bg-white/20 text-white'
                    }`}>
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="font-black uppercase tracking-tight italic text-sm">{option}</span>
                  </div>
                  
                  {variant === 'correct' && <CheckCircle2 className="absolute right-6 top-1/2 -translate-y-1/2 w-6 h-6 text-white/50" />}
                  {variant === 'wrong' && <XCircle className="absolute right-6 top-1/2 -translate-y-1/2 w-6 h-6 text-white/50" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Leaderboard */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-50 space-y-6">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <Users className="w-5 h-5 text-secondary" />
                 <h3 className="text-xs font-black text-secondary uppercase tracking-widest">Live Arena Standings</h3>
              </div>
              <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Real-time Sync</span>
              </div>
           </div>

           <div className="space-y-3">
              {leaderboard.sort((a, b) => b.score - a.score).map((player, idx) => (
                <div key={player.user_id} className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50/50 border border-gray-100 group hover:border-primary/20 transition-all">
                  <div className="w-6 text-xs font-black text-gray-400 italic">#{idx + 1}</div>
                  <div className="w-10 h-10 rounded-xl bg-white overflow-hidden p-0.5 border border-gray-100">
                    <img src={player.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.name}`} className="w-full h-full object-cover rounded-lg" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-black text-secondary uppercase italic truncate">{player.name}</h4>
                      {player.user_id === room.host_id && <Crown className="w-3 h-3 text-yellow-500" />}
                    </div>
                  </div>
                  <div className="text-lg font-black text-primary italic">{player.score}</div>
                </div>
              ))}
           </div>
        </div>

        {/* Host Controls */}
        {isHost && showResult && !isFinished && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-10 left-0 right-0 px-6 flex justify-center"
          >
            <button 
              onClick={handleNextQuestion}
              className="bg-secondary text-white px-12 py-5 rounded-[2rem] font-black uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
            >
              Next Question
              <ArrowLeft className="w-5 h-5 rotate-180" />
            </button>
          </motion.div>
        )}
      </main>
    </div>
  );
}
