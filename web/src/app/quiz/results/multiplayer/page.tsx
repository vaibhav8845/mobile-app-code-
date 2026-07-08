'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { Trophy, Home, RotateCcw, Loader2, Award, Zap, Users } from 'lucide-react';
import { multiplayerApi } from '@/services/quiz/multiplayerApi';

function MultiplayerResultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameId = searchParams.get('gameId');
  const [loading, setLoading] = useState(true);
  const [gameState, setGameState] = useState<any>(null);

  useEffect(() => {
    if (gameId) {
      fetchFinalState();
    }
  }, [gameId]);

  const fetchFinalState = async () => {
    try {
      const state = await multiplayerApi.getGameState(parseInt(gameId!));
      setGameState(state);
      // Finalize game on server
      await multiplayerApi.finishGame(parseInt(gameId!));
    } catch (err) {
      console.error('Error fetching final state:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background-app flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <h2 className="text-xl font-black italic text-secondary uppercase tracking-widest">Calculating Results...</h2>
      </div>
    );
  }

  const scores = gameState?.scores || [];
  const myScore = scores.find((s: any) => s.user_id === gameState?.user_id);
  const others = scores.filter((s: any) => s.user_id !== gameState?.user_id);
  const winner = [...scores].sort((a, b) => b.score - a.score)[0];
  const isWinner = myScore?.user_id === winner?.user_id;

  return (
    <main className="min-h-screen bg-background-app py-16 px-6">
      <div className="max-w-2xl mx-auto space-y-12">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-4"
        >
          <div className="inline-block relative">
            <Trophy className={`w-24 h-24 mx-auto ${isWinner ? 'text-yellow-400' : 'text-gray-400'} fill-current`} />
            <motion.div 
              animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -top-4 -right-4 text-4xl"
            >
              {isWinner ? '✨' : '💫'}
            </motion.div>
          </div>
          <h1 className="text-5xl font-black text-secondary italic uppercase tracking-tighter leading-none">
            {isWinner ? 'Victory!' : 'Good Effort!'}
          </h1>
          <p className="text-xs font-black text-gray-400 uppercase tracking-[0.4em]">
            Battle Arena Results
          </p>
        </motion.div>

        {/* Scoreboard */}
        <div className="bg-white rounded-[3rem] p-10 shadow-2xl shadow-primary/5 border border-gray-50 space-y-8">
          <div className="grid grid-cols-2 gap-8">
            <div className="text-center space-y-2">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Your Score</span>
              <p className="text-6xl font-black text-primary italic leading-none">{myScore?.score || 0}</p>
              <p className="text-[10px] font-bold text-gray-300 uppercase">Points</p>
            </div>
            <div className="text-center space-y-2 border-l border-gray-100">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Opponent</span>
              <p className="text-6xl font-black text-secondary italic leading-none">{others[0]?.score || 0}</p>
              <p className="text-[10px] font-bold text-gray-300 uppercase">{others[0]?.name || 'Challenger'}</p>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-50">
            <div className="flex items-center justify-between px-4">
              <div className="flex items-center gap-3">
                <Award className="w-5 h-5 text-yellow-500" />
                <span className="text-xs font-black text-secondary uppercase tracking-widest">Final Rank</span>
              </div>
              <span className="text-xl font-black text-secondary italic uppercase tracking-tight">
                {isWinner ? '#1 Champion' : '#2 Runner Up'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button 
            onClick={() => router.push('/quiz')}
            className="bg-primary text-white py-5 rounded-[2rem] font-black text-sm italic uppercase tracking-widest shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-95 transition-all"
          >
            <RotateCcw className="w-5 h-5" />
            Play Again
          </button>
          <button 
            onClick={() => router.push('/dashboard')}
            className="bg-secondary text-white py-5 rounded-[2rem] font-black text-sm italic uppercase tracking-widest shadow-xl shadow-secondary/20 flex items-center justify-center gap-3 active:scale-95 transition-all"
          >
            <Home className="w-5 h-5" />
            Go Home
          </button>
        </div>
      </div>
    </main>
  );
}

export default function MultiplayerResultPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <MultiplayerResultContent />
    </Suspense>
  );
}
