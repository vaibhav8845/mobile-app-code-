'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Lock, Key, ChevronRight, ArrowLeft, Loader2, Zap } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { roomApi } from '@/services/quiz/roomApi';

interface MultiplayerModeSelectionProps {
  category: any;
  onPublicMatch: () => void;
  onRoomReady: (room: any) => void;
  onBack: () => void;
  language: string;
}

export default function MultiplayerModeSelection({ 
  category, 
  onPublicMatch, 
  onRoomReady, 
  onBack,
  language 
}: MultiplayerModeSelectionProps) {
  const { tr } = useLang();
  const [mode, setMode] = useState<'select' | 'join'>('select');
  const [loading, setLoading] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');

  const getCategoryName = () => category?.title || category?.name || 'Quiz';
  const getQuizType = () => category?.type || 'technical';

  const handleCreatePrivate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await roomApi.create('private', getCategoryName(), getQuizType(), 10, language);
      if (res.error) throw new Error(res.error);
      const room = res.room || res;
      onRoomReady(room);
    } catch (err: any) {
      setError(err.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = async () => {
    if (joinCode.length < 6) return;
    setLoading(true);
    setError('');
    try {
      const res = await roomApi.join(joinCode.toUpperCase(), language);
      if (res.error) throw new Error(res.error);
      const room = res.room || res;
      onRoomReady(room);
    } catch (err: any) {
      setError(err.message || 'Room not found');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-6">
        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-xl shadow-primary/10">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-black text-secondary italic uppercase tracking-tight leading-none mb-2">Setting Up Arena...</h2>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Preparing your battlefield</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-8 py-4">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={mode === 'join' ? () => setMode('select') : onBack} 
          className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100 hover:scale-105 active:scale-95 transition-all"
        >
          <ArrowLeft className="w-5 h-5 text-primary" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-primary fill-primary" />
            <span className="text-[9px] font-black text-primary uppercase tracking-[0.2em]">{tr.multiplayer}</span>
          </div>
          <h3 className="text-2xl font-black text-secondary italic uppercase tracking-tighter leading-none">
            {mode === 'join' ? 'Enter Access Code' : 'Choose Your Battle'}
          </h3>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'select' ? (
          <motion.div 
            key="selection"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Public Match */}
            <button 
              onClick={onPublicMatch}
              className="w-full bg-white p-6 rounded-[2.5rem] flex items-center gap-6 group hover:shadow-xl hover:shadow-primary/5 transition-all border border-transparent hover:border-primary/10"
            >
              <div className="w-16 h-16 bg-emerald-50 rounded-[1.5rem] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Globe className="w-8 h-8 text-emerald-600" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="text-lg font-black text-secondary italic uppercase leading-none mb-2">{tr.joinPublicRoom || 'Quick Match'}</h4>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{tr.autoMatchPlayers || 'Auto-match with online players'}</p>
              </div>
              <ChevronRight className="w-6 h-6 text-gray-200 group-hover:text-primary transition-colors" />
            </button>

            {/* Create Private */}
            <button 
              onClick={handleCreatePrivate}
              className="w-full bg-white p-6 rounded-[2.5rem] flex items-center gap-6 group hover:shadow-xl hover:shadow-primary/5 transition-all border border-transparent hover:border-primary/10"
            >
              <div className="w-16 h-16 bg-rose-50 rounded-[1.5rem] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Lock className="w-8 h-8 text-rose-600" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="text-lg font-black text-secondary italic uppercase leading-none mb-2">{tr.createPrivateRoom || 'Create Private'}</h4>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{tr.inviteFriends || 'Challenge your friends via code'}</p>
              </div>
              <ChevronRight className="w-6 h-6 text-gray-200 group-hover:text-primary transition-colors" />
            </button>

            {/* Join with Code */}
            <button 
              onClick={() => setMode('join')}
              className="w-full bg-white p-6 rounded-[2.5rem] flex items-center gap-6 group hover:shadow-xl hover:shadow-primary/5 transition-all border border-transparent hover:border-primary/10"
            >
              <div className="w-16 h-16 bg-blue-50 rounded-[1.5rem] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Key className="w-8 h-8 text-blue-600" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="text-lg font-black text-secondary italic uppercase leading-none mb-2">{tr.joinWithCode || 'Join with Code'}</h4>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{tr.enterInviteCode || 'Enter a 6-character room code'}</p>
              </div>
              <ChevronRight className="w-6 h-6 text-gray-200 group-hover:text-primary transition-colors" />
            </button>
          </motion.div>
        ) : (
          <motion.div 
            key="join-code"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-[3rem] p-10 shadow-2xl shadow-primary/5 border border-gray-50 flex flex-col items-center text-center space-y-8"
          >
            <div className="w-16 h-16 bg-primary/5 rounded-[1.5rem] flex items-center justify-center text-2xl font-black text-primary">#</div>
            
            <div className="space-y-6 w-full">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em]">ENTER 6-DIGIT CODE</p>
              <input 
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="XXXXXX"
                className="w-full bg-gray-50 border-2 border-gray-100 rounded-3xl p-6 text-center text-4xl font-black text-secondary tracking-[0.5em] focus:border-primary focus:ring-0 outline-none uppercase transition-all"
                autoFocus
              />
            </div>

            {error && (
              <div className="text-red-500 text-xs font-black uppercase tracking-widest bg-red-50 px-4 py-2 rounded-xl border border-red-100">
                ⚠️ {error}
              </div>
            )}

            <button 
              onClick={handleJoinByCode}
              disabled={joinCode.length < 6}
              className={`w-full py-5 rounded-3xl text-sm font-black uppercase tracking-[0.2em] transition-all ${
                joinCode.length === 6 
                  ? 'bg-primary text-white shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95' 
                  : 'bg-gray-100 text-gray-400'
              }`}
            >
              Join Battlefield
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
