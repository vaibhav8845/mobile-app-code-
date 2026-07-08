'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import { 
  Home, 
  RotateCcw, 
  Eye, 
  Share2, 
  FileText, 
  Trophy, 
  Clock, 
  CheckCircle2, 
  XCircle,
  Award
} from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useRouter, useSearchParams } from 'next/navigation';

function ResultsContent() {
  const { tr } = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const score = parseInt(searchParams.get('score') || '0');
  const total = parseInt(searchParams.get('total') || '0');

  const totalMarks = total * 10;
  const correct = Math.round(score / 10);
  const wrong = total - correct;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const isPass = accuracy >= 60;

  const handleShare = async () => {
    const msg =
      `🎯 I just scored ${score}/${totalMarks} on a Quiz!\n` +
      `✅ Correct: ${correct}  ❌ Wrong: ${wrong}  🎯 Accuracy: ${accuracy}%\n` +
      `${isPass ? tr.greatJob : tr.keepTrying}\n\n` +
      `👉 Play now at: ${window.location.origin}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Quiz Score',
          text: msg,
          url: window.location.origin,
        });
      } catch (err) {
        console.error(err);
      }
    } else {
      await navigator.clipboard.writeText(msg);
      alert('Score copied to clipboard!');
    }
  };

  const ACTIONS = [
    { icon: RotateCcw, label: tr.playAgain, color: 'bg-[#4D807E]', shadow: 'shadow-[#4D807E]/40', onPress: () => router.push('/quiz') },
    { icon: Eye, label: tr.review, color: 'bg-[#85B293]', shadow: 'shadow-[#85B293]/40', onPress: () => {} },
    { icon: Share2, label: tr.shareScore, color: 'bg-[#EDA665]', shadow: 'shadow-[#EDA665]/40', onPress: handleShare },
    { icon: FileText, label: tr.generatePdf, color: 'bg-[#69B2F4]', shadow: 'shadow-[#69B2F4]/40', onPress: () => {} },
    { icon: Home, label: tr.home, color: 'bg-[#F27778]', shadow: 'shadow-[#F27778]/40', onPress: () => router.push('/') },
    { icon: Trophy, label: tr.leaderboard, color: 'bg-[#8B9197]', shadow: 'shadow-[#8B9197]/40', onPress: () => {} },
  ];

  return (
    <div className="min-h-screen bg-background-app pb-20 font-sans text-secondary">
      <main className="max-w-2xl mx-auto px-6 pt-12 flex flex-col items-center">
        
        {/* Header */}
        <h1 className="text-lg font-black italic tracking-[0.2em] uppercase text-[#4D807E] mb-8 font-serif">
          {tr.score}
        </h1>

        {/* Score Rings */}
        <div className="w-72 h-72 rounded-full bg-[#EBE6D8] flex items-center justify-center relative mb-12 shadow-sm">
          <div className="w-56 h-56 rounded-full bg-[#F9F8F4] flex items-center justify-center shadow-xl shadow-[#C4BC9F]/30">
            <div className="w-44 h-44 rounded-full bg-white flex flex-col items-center justify-center shadow-md shadow-[#D3CCB5]/50">
              <span className="text-sm font-black italic text-gray-800 font-serif mb-1 uppercase tracking-tight">
                {tr.yourScore}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-6xl font-black text-[#4A7A7B] font-serif leading-none italic">
                  {score}
                </span>
                <span className="text-xl font-black text-[#4A7A7B] font-serif italic">pt</span>
              </div>
              <span className={`text-[11px] font-black italic mt-3 font-serif uppercase tracking-widest ${isPass ? 'text-[#7BA48E]' : 'text-[#D46B67]'}`}>
                {isPass ? tr.greatJob : tr.keepTrying}
              </span>
            </div>
          </div>
        </div>

        {/* Stats Card */}
        <div className="w-full bg-white rounded-[2rem] p-8 flex shadow-sm border border-gray-100 mb-12">
          {/* Left Column */}
          <div className="flex-1 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-[#7BA48E]" />
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-[#7BA48E] font-serif italic leading-none">
                  {String(correct).padStart(2, '0')}
                </span>
                <span className="text-xs font-black text-gray-500 uppercase tracking-widest font-serif">{tr.correct}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-[#4A7678]" />
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-black text-gray-500 uppercase tracking-widest font-serif">{tr.accuracy}</span>
                <span className="text-lg font-black text-[#4A7678] font-serif italic leading-none">{accuracy}%</span>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="w-[1px] bg-[#EAE6D9] mx-4 self-stretch" />

          {/* Right Column */}
          <div className="flex-1 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-[#D46B67]" />
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-[#D46B67] font-serif italic leading-none">
                  {String(wrong).padStart(2, '0')}
                </span>
                <span className="text-xs font-black text-gray-500 uppercase tracking-widest font-serif">{tr.wrong}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Award className="w-5 h-5 text-[#4A7678]" />
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-black text-gray-500 uppercase tracking-widest font-serif">{tr.totalQ}</span>
                <span className="text-lg font-black text-[#4A7678] font-serif italic leading-none">{total}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions Grid */}
        <div className="grid grid-cols-3 gap-y-10 w-full px-4">
          {ACTIONS.map((action, i) => (
            <div key={i} className="flex flex-col items-center gap-3">
              <button 
                onClick={action.onPress}
                className={`w-16 h-16 rounded-full flex items-center justify-center ${action.color} text-white shadow-xl ${action.shadow} transition-transform active:scale-90 hover:scale-105`}
              >
                <action.icon className="w-7 h-7" />
              </button>
              <span className="text-[10px] font-black text-gray-800 text-center uppercase tracking-widest font-serif leading-tight max-w-[80px]">
                {action.label}
              </span>
            </div>
          ))}
        </div>

      </main>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background-app" />}>
      <ResultsContent />
    </Suspense>
  );
}
