'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Loader2, ShieldAlert, Zap, Trophy, Users } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { multiplayerApi } from '@/services/quiz/multiplayerApi';
import roomWebSocket from '@/services/quiz/roomWebSocket';
import { useRouter, useSearchParams } from 'next/navigation';

export default function MultiplayerQuizPlayer() {
  const { tr } = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();

  const gameId = searchParams.get('gameId');
  const opponentName = searchParams.get('opponentName') || 'Challenger';
  const isBot = searchParams.get('isBot') === 'true';

  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [myScore, setMyScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (!gameId) {
      router.push('/quiz');
      return;
    }
    
    // Get user from localStorage
    const userData = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (userData) {
      const user = JSON.parse(userData);
      setCurrentUserId(user.id.toString());
    }

    startGame();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      roomWebSocket.disconnect();
    };
  }, [gameId]);

  useEffect(() => {
    if (gameId && currentUserId) {
      // Connect to WebSocket using the game-specific channel logic from the app
      roomWebSocket.connect(gameId, (event, data) => {
        // App uses "GameUpdated" or "score_update"
        if (event === 'GameUpdated' || event === 'score_update') {
          handleScoreUpdate(data);
        }
      });
    }
  }, [gameId, currentUserId]);

  useEffect(() => {
    if (!loading && questions.length > 0) {
      startTimer();
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [loading, currentIndex]);

  const startGame = async () => {
    try {
      setLoading(true);
      const result = await multiplayerApi.startGame(parseInt(gameId!));
      
      if (!result.questions || result.questions.length === 0) {
        throw new Error('No questions available');
      }
      
      const formattedQuestions = result.questions.map((gq: any) => ({
        id: gq.question.id,
        question: gq.question.question,
        options: gq.question.options.map((opt: any) => opt.option_text),
        correct: gq.question.correct_option
      }));
      
      setQuestions(formattedQuestions);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to start battle');
      setLoading(false);
    }
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(15);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleTimerComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleTimerComplete = () => {
    if (currentIndex >= questions.length - 1) {
      finishGame();
    } else {
      moveToNext();
    }
  };

  const moveToNext = () => {
    setCurrentIndex(prev => prev + 1);
    setSelectedOption(null);
    setAnswered(false);
    setShowResult(false);
    setTimeLeft(15);
  };

  const handleScoreUpdate = (data: any) => {
    const isPlayer1 = data.player1_id?.toString() === currentUserId;
    if (isPlayer1) {
      setMyScore(parseInt(data.player1_score) || 0);
      setOpponentScore(parseInt(data.player2_score) || 0);
    } else {
      setMyScore(parseInt(data.player2_score) || 0);
      setOpponentScore(parseInt(data.player1_score) || 0);
    }
  };

  const handleOptionSelect = async (index: number) => {
    if (answered) return;
    
    setAnswered(true);
    setSelectedOption(index);
    
    const correctIndex = parseInt(questions[currentIndex].correct);
    const correct = index === correctIndex;
    setIsCorrect(correct);
    setShowResult(true);

    if (correct) {
      setMyScore(prev => prev + 10);
    }

    try {
      const result = await multiplayerApi.submitAnswer(
        parseInt(gameId!),
        questions[currentIndex].id,
        index
      );
      
      if (result.game) {
        handleScoreUpdate(result.game);
      }
    } catch (err) {
      console.error('Answer submission error:', err);
    }
  };

  const finishGame = async () => {
    try {
      await multiplayerApi.finishGame(parseInt(gameId!));
      router.push(`/quiz/results/multiplayer?gameId=${gameId}&myScore=${myScore}&opponentScore=${opponentScore}`);
    } catch (err) {
      router.push(`/quiz/results/multiplayer?gameId=${gameId}&myScore=${myScore}&opponentScore=${opponentScore}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background-app flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <h2 className="text-xl font-black italic text-secondary uppercase tracking-widest">Loading Battle...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background-app flex flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="w-16 h-16 text-error mb-4" />
        <h2 className="text-xl font-black italic text-secondary uppercase">{error}</h2>
        <button onClick={() => router.push('/quiz')} className="mt-8 bg-primary text-white px-8 py-4 rounded-2xl font-black italic shadow-xl shadow-primary/20">
          {tr.goBack}
        </button>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];

  return (
    <div className="min-h-screen bg-background-app pb-12 font-sans overflow-x-hidden">
      {/* Premium Header */}
      <header className="px-6 pt-12 pb-8 max-w-4xl mx-auto flex flex-col items-center gap-8">
        <div className="w-full flex justify-between items-center">
           <button onClick={() => router.back()} className="w-12 h-12 bg-white/80 backdrop-blur rounded-2xl flex items-center justify-center shadow-lg shadow-black/5 active:scale-90 transition-transform">
            <ArrowLeft className="w-6 h-6 text-secondary" />
          </button>
          
          <div className="bg-emerald-500/10 text-emerald-600 px-6 py-2.5 rounded-2xl border border-emerald-500/10 flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em]">{tr.multiplayer}</span>
          </div>

          <div className="w-12 h-12 bg-white/80 backdrop-blur rounded-2xl flex items-center justify-center shadow-lg shadow-black/5">
             <span className="text-lg font-black text-primary italic leading-none">{timeLeft}</span>
          </div>
        </div>

        {/* Live Scoreboard */}
        <div className="w-full flex gap-4">
          {/* Player 1 (You) */}
          <div className="flex-1 bg-primary rounded-[2.5rem] p-5 shadow-2xl shadow-primary/20 flex items-center gap-4 border border-white/20">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white/20 p-1">
              <img 
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUserId}`} 
                alt="Me" 
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-black text-white/60 uppercase tracking-widest leading-none mb-1">You</p>
              <p className="text-2xl font-black text-white italic leading-none">{myScore}</p>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-xl font-black text-primary italic">VS</div>
          </div>

          {/* Player 2 (Opponent) */}
          <div className="flex-1 bg-white rounded-[2.5rem] p-5 shadow-xl flex items-center gap-4 border border-gray-50">
            <div className="flex-1 min-w-0 text-right">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1 truncate">{opponentName}</p>
              <p className="text-2xl font-black text-secondary italic leading-none">{opponentScore}</p>
            </div>
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gray-100 p-1">
              <img 
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${opponentName}`} 
                alt="Opponent" 
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Battle Arena Progress */}
      <div className="max-w-xl mx-auto px-6 mb-10">
        <div className="flex gap-1.5 h-1.5">
          {questions.map((_, i) => (
            <div 
              key={i}
              className={`flex-1 rounded-full transition-all duration-500 ${
                i < currentIndex ? 'bg-primary' : 
                i === currentIndex ? 'bg-primary/30 animate-pulse' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main Question Card */}
      <main className="max-w-2xl mx-auto px-6">
        <AnimatePresence mode="wait">
          {currentQuestion && (
            <motion.div 
              key={currentIndex}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.05, y: -20 }}
              className="bg-white rounded-[3.5rem] p-10 shadow-2xl shadow-primary/5 border border-gray-50 relative overflow-hidden"
            >
              {/* Question Header */}
              <div className="space-y-4 mb-10">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Zap className="w-4 h-4 text-primary fill-primary" />
                  </div>
                  <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">Round {currentIndex + 1}</span>
                </div>
                <h2 className="text-2xl font-black text-secondary italic leading-[1.3] uppercase tracking-tight font-serif">
                  {currentQuestion.question}
                </h2>
              </div>

              {/* Options Grid */}
              <div className="grid grid-cols-1 gap-4">
                {currentQuestion.options.map((option: string, i: number) => {
                  const isCorrectOption = i === parseInt(currentQuestion.correct);
                  let style = "bg-gray-50 border-gray-100 text-secondary";
                  
                  if (showResult) {
                    if (isCorrectOption) style = "bg-emerald-500 border-emerald-500 text-white shadow-xl shadow-emerald-500/30";
                    else if (selectedOption === i) style = "bg-red-500 border-red-500 text-white shadow-xl shadow-red-500/30";
                    else style = "opacity-40 bg-gray-50 border-gray-100 text-secondary grayscale";
                  } else if (selectedOption === i) {
                    style = "bg-primary border-primary text-white shadow-xl shadow-primary/30";
                  }

                  return (
                    <button
                      key={i}
                      disabled={answered}
                      onClick={() => handleOptionSelect(i)}
                      className={`w-full group flex items-center gap-5 p-6 rounded-[2rem] border-2 transition-all active:scale-[0.98] ${style}`}
                    >
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black italic text-lg ${
                        (showResult && (isCorrectOption || selectedOption === i)) || selectedOption === i 
                          ? 'bg-white/20 text-white' : 'bg-white text-primary shadow-sm'
                      }`}>
                        {String.fromCharCode(65 + i)}
                      </div>
                      <span className="flex-1 text-sm font-black italic uppercase leading-snug text-left tracking-tight">
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Instant Feedback Overlay */}
              <AnimatePresence>
                {showResult && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-8 flex justify-center"
                  >
                    <div className={`px-6 py-3 rounded-2xl flex items-center gap-3 ${isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${isCorrect ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                        {isCorrect ? '✓' : '✗'}
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest">
                        {isCorrect ? 'Correct! Quick reflex' : 'Oops! Wrong answer'}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
