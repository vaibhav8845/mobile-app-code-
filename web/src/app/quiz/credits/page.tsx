'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Wallet, Info, ChevronRight, Zap, Award, Star, History } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { updateUser } from '@/store/authSlice';
import { apiService } from '@/services/api';
import BottomNav from '@/components/BottomNav';

export default function CreditsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, token } = useAppSelector((state) => state.auth);
  const [isLoading, setIsLoading] = useState(false);

  // Format credits
  const formatCredits = (creditValue: any) => {
    const num = parseFloat(creditValue || '0');
    return num % 1 === 0 ? Math.floor(num).toString() : num.toFixed(2);
  };

  return (
    <div className="min-h-screen bg-background-app pb-20 font-sans">
      <header className="px-6 pt-10 pb-6 flex items-center gap-4 max-w-2xl mx-auto">
        <button onClick={() => router.push('/quiz')} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-secondary" />
        </button>
        <h1 className="text-xl font-black text-secondary italic uppercase tracking-tight">Wallet & Credits</h1>
      </header>

      <main className="max-w-2xl mx-auto px-6 space-y-6">
        {/* Credits Overview Card */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 flex flex-col items-center">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Wallet className="w-10 h-10 text-primary" />
          </div>
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Master Credits</span>
          <div className="flex items-baseline gap-1">
            <span className="text-5xl font-black text-secondary italic leading-none">{formatCredits(user?.credits)}</span>
            <span className="text-sm font-black text-primary uppercase tracking-widest">CR</span>
          </div>

          <div className="flex gap-3 mt-8 w-full">
            <div className="flex-1 bg-background-app rounded-2xl p-4 flex flex-col items-center border border-gray-100">
              <span className="text-xs font-black text-secondary uppercase tracking-tighter mb-1">Default IV</span>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-lg font-black text-secondary leading-none">{user?.default_interview ?? 0}</span>
              </div>
            </div>
            <div className="flex-1 bg-background-app rounded-2xl p-4 flex flex-col items-center border border-gray-100">
              <span className="text-xs font-black text-secondary uppercase tracking-tighter mb-1">Custom IV</span>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-[#D18431]" />
                <span className="text-lg font-black text-secondary leading-none">{user?.custom_interview ?? 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Start Practice Card */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
            <Award className="w-8 h-8 text-blue-500" />
          </div>
          <h2 className="text-2xl font-black text-secondary italic uppercase tracking-tight mb-3">Start Your Interview</h2>
          <p className="text-sm text-gray-400 font-medium leading-relaxed mb-8 px-4">
            Start your interview practice with initial free credits to assess your skills and gain valuable insights.
          </p>
          <button 
            onClick={() => router.push('/quiz/interview')}
            className="w-full bg-primary text-white py-4 rounded-3xl font-black text-sm italic uppercase tracking-widest shadow-xl shadow-primary/20 active:scale-95 transition-all"
          >
            Get Started
          </button>
        </div>

        {/* Credit History (Quick view) */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] ml-2">Recent Transactions</h3>
          <div className="bg-white rounded-[2rem] p-2 shadow-sm border border-gray-100">
            {[
              { label: 'Interview Deduction', date: 'Today', amount: '-1.00', color: 'text-red-500', icon: Zap },
              { label: 'Quiz Completion', date: 'Yesterday', amount: '+0.50', color: 'text-emerald-500', icon: Star },
              { label: 'Weekly Bonus', date: 'May 1, 2026', amount: '+2.00', color: 'text-emerald-500', icon: History },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-2xl transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center">
                    <item.icon className="w-5 h-5 text-gray-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-secondary tracking-tight leading-none mb-1">{item.label}</p>
                    <p className="text-[10px] font-medium text-gray-400 uppercase tracking-widest">{item.date}</p>
                  </div>
                </div>
                <span className={`text-sm font-black italic ${item.color}`}>{item.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
