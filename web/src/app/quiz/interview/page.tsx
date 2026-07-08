'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Loader2, Sparkles, UserCheck, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { updateUser } from '@/store/authSlice';
import { apiService } from '@/services/api';
import BottomNav from '@/components/BottomNav';

export default function InterviewPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, token } = useAppSelector((state) => state.auth);
  const [loading, setLoading] = useState(false);

  const handleInterviewStart = async (type: 'default' | 'custom') => {
    const limitKey = type === 'default' ? 'default_interview' : 'custom_interview';
    const limit = user ? (Number(user[limitKey as keyof typeof user]) || 0) : 0;
    const masterCredits = user ? (Number(user.credits) || 0) : 0;

    if (limit <= 0 && masterCredits <= 0) {
      alert(`You have used all your ${type === 'default' ? 'Default' : 'Custom'} Interview attempts and have no general credits left. Please upgrade your plan.`);
      router.push('/quiz/credits');
      return;
    }

    try {
      setLoading(true);
      if (token) {
        const actionType = type === 'default' ? 'default_interview' : 'custom_interview';
        // In a real app, we'd call the deduction API here
        // const deductResponse = await apiService.checkCredits(token, actionType);
        
        // For now, we'll navigate
        if (type === 'default') {
          router.push('/interview/domain');
        } else {
          router.push('/interview/custom');
        }
      } else {
        router.push('/login');
      }
    } catch (error) {
      console.error('Interview start failed:', error);
      alert('Failed to process interview credits. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-app pb-20 font-sans">
      <header className="px-6 pt-10 pb-6 flex items-center gap-4 max-w-2xl mx-auto">
        <button onClick={() => router.push('/quiz')} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-secondary" />
        </button>
        <h1 className="text-xl font-black text-secondary italic uppercase tracking-tight">Interview Type</h1>
      </header>

      <main className="max-w-2xl mx-auto px-6 space-y-6">
        {loading && (
          <div className="bg-white p-4 rounded-2xl flex items-center justify-center gap-3 shadow-sm border border-gray-100">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
            <span className="text-sm font-bold text-primary uppercase tracking-widest">Processing Credits...</span>
          </div>
        )}

        {/* Default Interview Card */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleInterviewStart('default')}
          disabled={loading}
          className="w-full bg-white rounded-[2.5rem] p-8 border-2 border-orange-100 shadow-xl shadow-orange-900/5 text-left relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-orange-500/20">
              <UserCheck className="w-8 h-8 text-white" />
            </div>
            
            <h2 className="text-2xl font-black text-[#D0531B] italic uppercase tracking-tight mb-3">Default Interview</h2>
            <p className="text-sm text-gray-500 font-medium leading-relaxed mb-4">
              Select up to 3 technologies you want to focus on, choose your experience level, and start your AI-driven mock interview.
            </p>
            <p className="text-sm text-gray-500 font-bold italic mb-6">
              Gain insights and improve your performance instantly!
            </p>
            
            <div className="bg-[#D0531B] text-white px-6 py-2.5 rounded-full inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest shadow-lg shadow-orange-500/20">
              Click Here
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </motion.button>

        {/* Custom Interview Card */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleInterviewStart('custom')}
          disabled={loading}
          className="w-full bg-white rounded-[2.5rem] p-8 border-2 border-gray-100 shadow-xl shadow-gray-900/5 text-left relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-gray-50 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-secondary/20">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            
            <h2 className="text-2xl font-black text-secondary italic uppercase tracking-tight mb-3">Custom Interview</h2>
            <p className="text-sm text-gray-500 font-medium leading-relaxed mb-4">
              Simply paste the job description, specify your years of experience, and our AI tool will automatically identify relevant technologies.
            </p>
            <p className="text-sm text-gray-500 font-bold italic mb-6">
              Get ready to ace your interview with precision and confidence!
            </p>
            
            <div className="bg-secondary text-white px-6 py-2.5 rounded-full inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest shadow-lg shadow-secondary/20">
              Click Here
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </motion.button>
      </main>
      <BottomNav />
    </div>
  );
}
