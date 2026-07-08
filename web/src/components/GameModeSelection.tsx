'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { User, Users, ChevronRight, Zap } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';

interface GameModeSelectionProps {
  category: any;
  onModeSelect: (mode: 'single' | 'room') => void;
  onBack: () => void;
}

export default function GameModeSelection({ category, onModeSelect, onBack }: GameModeSelectionProps) {
  const { tr } = useLang();

  return (
    <div className="space-y-8">
      {/* Category Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-[2rem] p-6 flex items-center gap-6 shadow-sm border border-gray-50"
      >
        <div className="w-20 h-20 bg-background-input rounded-3xl flex items-center justify-center border border-gray-100 shadow-inner">
          {category?.icon && category.icon.startsWith('http') ? (
            <img src={category.icon} alt={category.name} className="w-12 h-12 object-contain" />
          ) : (
            <span className="text-4xl">{category?.icon || '🧠'}</span>
          )}
        </div>
        <div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{tr.stepCategory}</p>
          <h3 className="text-2xl font-black text-secondary italic leading-none uppercase tracking-tight">
            {category?.name || 'Quick Match'}
          </h3>
        </div>
      </motion.div>

      {/* Mode Selection Title */}
      <div className="text-center space-y-1">
        <h2 className="text-3xl font-black text-primary italic uppercase tracking-tight">{tr.chooseHowToPlay}</h2>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Pick your challenge level</p>
      </div>

      {/* Mode Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Single Player */}
        <motion.button
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onModeSelect('single')}
          className="bg-primary group relative overflow-hidden rounded-[2.5rem] p-8 text-left shadow-xl shadow-primary/20 border-t border-l border-white/20 transition-all"
        >
          <div className="relative z-10 flex flex-col h-full">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-6 backdrop-blur-sm border border-white/10">
              <User className="w-8 h-8 text-white" />
            </div>
            <h4 className="text-2xl font-black text-white italic uppercase tracking-tight mb-2 leading-none">
              {tr.singlePlayer}
            </h4>
            <p className="text-white/70 text-[11px] font-bold uppercase tracking-widest leading-relaxed mb-8 flex-1">
              {tr.singlePlayerDesc}
            </p>
            <div className="bg-black/20 self-start px-6 py-3 rounded-2xl flex items-center gap-2 group-hover:bg-black/30 transition-colors">
              <span className="text-white text-xs font-black uppercase tracking-widest">{tr.playSolo}</span>
              <ChevronRight className="w-4 h-4 text-white" />
            </div>
          </div>
          {/* Abstract background shape */}
          <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-colors" />
        </motion.button>

        {/* Multiplayer */}
        <motion.button
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onModeSelect('room')}
          className="bg-[#D46B67] group relative overflow-hidden rounded-[2.5rem] p-8 text-left shadow-xl shadow-[#D46B67]/20 border-t border-l border-white/20 transition-all"
        >
          <div className="relative z-10 flex flex-col h-full">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-6 backdrop-blur-sm border border-white/10">
              <Users className="w-8 h-8 text-white" />
            </div>
            <h4 className="text-2xl font-black text-white italic uppercase tracking-tight mb-2 leading-none">
              {tr.roomBattle}
            </h4>
            <p className="text-white/70 text-[11px] font-bold uppercase tracking-widest leading-relaxed mb-8 flex-1">
              {tr.roomBattleDesc}
            </p>
            <div className="bg-black/10 self-start px-6 py-3 rounded-2xl flex items-center gap-2 group-hover:bg-black/20 transition-colors">
              <span className="text-white text-xs font-black uppercase tracking-widest">{tr.playFriends}</span>
              <Zap className="w-4 h-4 text-white fill-white" />
            </div>
          </div>
          {/* Abstract background shape */}
          <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-colors" />
        </motion.button>
      </div>
    </div>
  );
}
