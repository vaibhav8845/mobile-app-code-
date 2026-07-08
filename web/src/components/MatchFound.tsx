'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLang } from '@/context/LanguageContext';

interface Player {
  name: string;
  profile_image?: string;
}

interface MatchFoundProps {
  player1: Player;
  player2: Player;
  onCountdownComplete: () => void;
}

export default function MatchFound({ player1, player2, onCountdownComplete }: MatchFoundProps) {
  const { tr } = useLang();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeout(onCountdownComplete, 500);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[200] bg-background-app flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 opacity-30">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-primary/20 blur-[120px] rounded-full" />
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-[#D46B67]/20 blur-[120px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2 mb-16"
      >
        <h2 className="text-4xl md:text-6xl font-black text-secondary italic uppercase tracking-tighter leading-none">
          🎮 {tr.matchFound || 'Match Found!'}
        </h2>
        <p className="text-xs md:text-sm font-black text-gray-400 uppercase tracking-[0.3em]">
          {tr.gettingReady || 'Get ready for battle'}
        </p>
      </motion.div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-12 md:gap-24 w-full max-w-4xl px-4 relative">
        {/* VS Text (Desktop Center) */}
        <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 10 }}
            className="text-8xl font-black text-secondary italic uppercase tracking-tighter opacity-10 select-none"
          >
            VS
          </motion.div>
        </div>

        {/* Player 1 */}
        <motion.div 
          initial={{ opacity: 0, x: -100 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col items-center space-y-6"
        >
          <div className="relative">
            <div className="w-32 h-32 md:w-48 md:h-48 rounded-[3rem] p-2 bg-white shadow-2xl shadow-primary/20 border-2 border-primary/20">
              <img 
                src={player1.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player1.name}`} 
                alt={player1.name}
                className="w-full h-full object-cover rounded-[2.5rem]"
              />
            </div>
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-primary text-white px-6 py-2 rounded-xl shadow-lg shadow-primary/20 border-2 border-white/20">
              <span className="text-xs font-black uppercase tracking-widest italic">Challenger</span>
            </div>
          </div>
          <h3 className="text-2xl font-black text-secondary italic uppercase truncate max-w-[200px]">{player1.name}</h3>
        </motion.div>

        {/* VS Text (Mobile only) */}
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="md:hidden text-5xl font-black text-primary italic uppercase tracking-tighter"
        >
          VS
        </motion.div>

        {/* Player 2 */}
        <motion.div 
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col items-center space-y-6"
        >
          <div className="relative">
            <div className="w-32 h-32 md:w-48 md:h-48 rounded-[3rem] p-2 bg-white shadow-2xl shadow-red-500/20 border-2 border-red-500/20">
              <img 
                src={player2.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player2.name}`} 
                alt={player2.name}
                className="w-full h-full object-cover rounded-[2.5rem]"
              />
            </div>
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-[#D46B67] text-white px-6 py-2 rounded-xl shadow-lg shadow-[#D46B67]/20 border-2 border-white/20">
              <span className="text-xs font-black uppercase tracking-widest italic">Opponent</span>
            </div>
          </div>
          <h3 className="text-2xl font-black text-secondary italic uppercase truncate max-w-[200px]">{player2.name}</h3>
        </motion.div>
      </div>

      {/* Countdown Footer */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-20 flex flex-col items-center space-y-4"
      >
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] mb-2">{tr.startingIn || 'Starting In'}</p>
        <div className="w-24 h-24 bg-secondary rounded-full flex items-center justify-center border-8 border-white shadow-2xl shadow-black/20">
          <AnimatePresence mode="wait">
            <motion.span 
              key={countdown}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              className="text-4xl font-black text-white"
            >
              {countdown}
            </motion.span>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
