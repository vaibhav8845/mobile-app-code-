'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, User, Users, Timer, AlertCircle, ArrowLeft, Bot, Zap } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import realTimeMatchmaking from '@/services/quiz/realTimeMatchmaking';
import userPresence from '@/services/quiz/userPresence';
import { multiplayerApi } from '@/services/quiz/multiplayerApi';
import { API_BASE } from '@/services/quiz/config';

interface MatchmakingProps {
  category: any;
  userId: string;
  onMatchFound: (data: any) => void;
  onBack: () => void;
}

export default function Matchmaking({ category, userId, onMatchFound, onBack }: MatchmakingProps) {
  const { tr } = useLang();
  const [status, setStatus] = useState('Initializing search...');
  const [error, setError] = useState('');
  const [onlineCount, setOnlineCount] = useState(1);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isWaiting, setIsWaiting] = useState(true);
  const [useRealTime, setUseRealTime] = useState(true);
  const stopSearchingRef = useRef(false);
  const searchTimeoutRef = useRef<any>(null);

  useEffect(() => {
    userPresence.initialize(userId, {
      onUserOnline: (data) => {
        setOnlineCount(prev => Math.max(prev, data.count || 2));
      }
    });
    
    startMatchmaking();
    
    // Timer interval
    const timerInterval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      stopSearchingRef.current = true;
      clearInterval(timerInterval);
      realTimeMatchmaking.stopMatchmaking();
      userPresence.goOffline();
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, []);

  const startMatchmaking = async () => {
    try {
      setError('');
      setStatus('Connecting to Arena...');
      setIsWaiting(true);
      setUseRealTime(true);
      setTimeLeft(30);

      // 1. Go online in presence service (Critical for Bot Assignment)
      await userPresence.goOnline(
        category.title || category.name || 'Quick Match',
        category.type || 'technical'
      );

      // 2. Initialize and start real-time searching
      realTimeMatchmaking.initialize(userId, {
        onUserOnline: (data) => {
          setOnlineCount(data.count || onlineCount);
        },
        onMatchFound: (matchData) => {
          if (stopSearchingRef.current) return;
          setStatus('Match Found! Preparing game...');
          setIsWaiting(false);
          setTimeout(() => {
            const opponentId = String(matchData.player1_id) === String(userId) ? matchData.player2_id : matchData.player1_id;
            onMatchFound({
              gameId: matchData.game_id,
              opponent: matchData.opponent || { name: 'Challenger ' + opponentId },
              isBot: false
            });
          }, 1500);
        },
        onQueueUpdate: (data) => {
          if (data.count) setOnlineCount(data.count);
        },
        onError: (err) => {
          console.error('Matchmaking error:', err);
        }
      });

      const res = await realTimeMatchmaking.startMatchmaking(
        category.title || category.name || 'Quick Match',
        category.type || 'technical'
      );
      
      if (res.status === 'INSTANT_MATCH') {
        setStatus('Instant Match Found!');
        setIsWaiting(false);
        onMatchFound({
          gameId: res.game_id,
          opponent: res.opponent,
          isBot: false
        });
      } else {
        setStatus('Searching for online players...');
        // Fallback to bot after 30s
        searchTimeoutRef.current = setTimeout(() => {
          if (!stopSearchingRef.current && useRealTime) {
            assignBot();
          }
        }, 30000);
      }
    } catch (err: any) {
      setError(err.message || 'Matchmaking failed');
    }
  };

  const assignBot = async (retryCount = 0) => {
    try {
      if (stopSearchingRef.current) return;
      
      setStatus(retryCount > 0 ? `Retrying AI Assignment (${retryCount})...` : 'Deploying AI Challenger...');
      
      // 1. Stop Real-time and Mark Offline to clear server status
      await realTimeMatchmaking.stopMatchmaking();
      await userPresence.goOffline();
      
      // 2. Explicitly abandon any pending matchmaking session (Mimicking Mobile)
      try {
        const token = localStorage.getItem('token');
        const numericUserId = parseInt(userId);
        if (token && !isNaN(numericUserId)) {
          await fetch(`${API_BASE}/matchmaking/abandon`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ user_id: numericUserId })
          });
        }
      } catch (_) {}

      // 3. Small delay to ensure server cleanup is complete
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // 4. Request bot assignment via joinMatchmaking (unified FormData endpoint)
      const res = await multiplayerApi.joinMatchmaking(
        category.title || category.name || 'Quick Match',
        category.type || 'technical'
      );
      
      console.log('🤖 Bot Assignment Response:', res);
      
      if (res.game_id) {
        setStatus('Match Found!');
        setIsWaiting(false);
        onMatchFound({
          gameId: res.game_id,
          opponent: res.opponent || { 
            id: 'bot_' + Math.floor(Math.random() * 1000), 
            name: 'AI Challenger' 
          },
          isBot: true
        });
      } else if (res.status === 'WAITING' && retryCount < 3) {
        const nextRetry = retryCount + 1;
        console.log(`⏳ Server still in WAITING state. Retry ${nextRetry}/3 in 3s...`);
        setStatus(`Finalizing AI Arena (${nextRetry}/3)...`);
        setTimeout(() => assignBot(nextRetry), 3000);
      } else {
        throw new Error(`Server returned status: ${res.status || 'UNKNOWN'}.`);
      }
    } catch (err) {
      console.error('Bot assignment failed:', err);
      if (retryCount < 2) {
        const nextRetry = retryCount + 1;
        setStatus(`Reconnecting to AI... (${nextRetry}/3)`);
        setTimeout(() => assignBot(nextRetry), 4000);
      } else {
        setError('Failed to assign AI opponent. Please try again.');
        setStatus('Retry assignment?');
      }
    }
  };

  const handleCancel = async () => {
    stopSearchingRef.current = true;
    await realTimeMatchmaking.stopMatchmaking();
    await userPresence.goOffline();
    onBack();
  };

  return (
    <div className="max-w-md mx-auto space-y-8 py-10">
      <div className="flex items-center gap-4">
        <button onClick={handleCancel} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100 hover:scale-105 active:scale-95 transition-all">
          <ArrowLeft className="w-5 h-5 text-primary" />
        </button>
        <h3 className="text-xl font-black text-secondary italic tracking-tight uppercase leading-none">{tr.multiplayer}</h3>
      </div>

      <div className="bg-white rounded-[3rem] p-10 shadow-2xl shadow-primary/5 border border-gray-50 flex flex-col items-center text-center space-y-8 relative overflow-hidden">
        {/* Animated Background Pulse */}
        <div className="absolute inset-0 bg-primary/5 animate-pulse" />
        
        <div className="relative z-10">
          <div className="w-24 h-24 bg-white rounded-[2.5rem] flex items-center justify-center mb-6 shadow-xl shadow-primary/10 mx-auto relative group">
            <div className="absolute inset-0 bg-primary/20 rounded-[2.5rem] animate-ping opacity-20" />
            <Zap className="w-10 h-10 text-primary fill-primary group-hover:scale-110 transition-transform" />
          </div>

          <div className="space-y-2">
            <h2 className="text-3xl font-black text-secondary italic uppercase tracking-tighter leading-none">
              {error ? 'Search Interrupted' : status}
            </h2>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">
              {category.title || category.name}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 w-full relative z-10">
          {[
            { label: 'Queue', value: '1', icon: Users },
            { label: 'Online', value: onlineCount, icon: User },
            { label: 'Limit', value: `${timeLeft}s`, icon: Timer, color: 'text-orange-500' }
          ].map((stat, i) => (
            <div key={i} className="bg-gray-50/50 p-4 rounded-[2rem] border border-gray-100">
              <span className={`text-xl font-black italic block leading-none mb-1 ${stat.color || 'text-secondary'}`}>{stat.value}</span>
              <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">{stat.label}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="w-full bg-red-50 p-4 rounded-3xl border border-red-100 flex items-center gap-3 relative z-10 animate-bounce">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-[11px] font-bold text-red-600 text-left leading-tight uppercase tracking-tight">{error}</p>
          </div>
        )}

        <button 
          onClick={handleCancel}
          className="w-full py-5 rounded-3xl border-2 border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] hover:bg-gray-50 transition-all relative z-10"
        >
          Cancel Search
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 px-2">
          <Users className="w-4 h-4 text-primary" />
          <span className="text-[10px] font-black text-secondary uppercase tracking-[0.2em]">Active Challengers</span>
        </div>
        
        <div className="bg-white p-4 rounded-[2rem] border border-gray-50 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
            <User className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="flex-1">
            <h4 className="text-xs font-black text-secondary italic uppercase tracking-widest">Test</h4>
            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Ready for Battle</p>
          </div>
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
        </div>
      </div>
    </div>
  );
}
