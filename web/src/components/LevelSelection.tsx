'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Zap, Target, ShieldAlert } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';

interface LevelSelectionProps {
  category: any;
  onLevelSelect: (level: string) => void;
  onBack: () => void;
}

export default function LevelSelection({ category, onLevelSelect, onBack }: LevelSelectionProps) {
  const { tr } = useLang();

  const LEVELS = [
    { 
      id: 'easy', 
      label: tr.easy, 
      desc: tr.easyDesc, 
      color: 'text-emerald-500', 
      bg: 'bg-emerald-50', 
      icon: Zap,
      borderColor: 'hover:border-emerald-500'
    },
    { 
      id: 'medium', 
      label: tr.medium, 
      desc: tr.mediumDesc, 
      color: 'text-orange-500', 
      bg: 'bg-orange-50', 
      icon: Target,
      borderColor: 'hover:border-orange-500'
    },
    { 
      id: 'difficult', 
      label: tr.difficult, 
      desc: tr.difficultDesc, 
      color: 'text-red-500', 
      bg: 'bg-red-50', 
      icon: ShieldAlert,
      borderColor: 'hover:border-red-500'
    },
  ];

  return (
    <div className="space-y-8 py-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="w-10 h-10 bg-background-input rounded-full flex items-center justify-center transition-transform active:scale-90 shadow-sm border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-primary" />
        </button>
        <div className="space-y-1">
          <h3 className="text-xl font-black text-secondary italic tracking-tight uppercase leading-none">{tr.selectDifficulty}</h3>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">
            {category?.title || category?.name}
          </p>
        </div>
      </div>

      {/* Level Cards */}
      <div className="grid grid-cols-1 gap-4">
        {LEVELS.map((level, i) => (
          <motion.button
            key={level.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onLevelSelect(level.id)}
            className={`w-full flex items-center gap-6 p-6 bg-white rounded-[2rem] border-2 border-gray-50 ${level.borderColor} transition-all text-left shadow-sm group`}
          >
            <div className={`w-16 h-16 ${level.bg} rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110`}>
              <level.icon className={`w-8 h-8 ${level.color}`} />
            </div>
            <div className="flex-1">
              <h4 className={`text-xl font-black italic uppercase tracking-tight leading-none mb-1 ${level.color}`}>
                {level.label}
              </h4>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                {level.desc}
              </p>
            </div>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl font-black transition-colors ${level.bg} ${level.color}`}>
              →
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
