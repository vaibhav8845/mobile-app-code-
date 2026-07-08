'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Star, Flame, Award, Loader2, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiService } from '@/services/api';
import BottomNav from '@/components/BottomNav';

const AVATAR_COLORS = ['bg-[#375C53]', 'bg-[#D6892D]', 'bg-[#5B7FA6]', 'bg-[#8B5CF6]', 'bg-[#D8604C]'];

export default function LeaderboardPage() {
  const router = useRouter();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await apiService.getLeaderboard();
        setLeaderboard(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  // Reorder for podium: [2nd, 1st, 3rd]
  const podiumOrder = [
    top3[1] ? { ...top3[1], rank: 2 } : null,
    top3[0] ? { ...top3[0], rank: 1 } : null,
    top3[2] ? { ...top3[2], rank: 3 } : null,
  ].filter(Boolean);

  const getInitials = (name: string) => 
    (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-background-app pb-32 font-sans">
      <header className="px-6 pt-10 pb-6 flex items-center gap-4 max-w-2xl mx-auto">
        <button onClick={() => router.push('/quiz')} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-secondary" />
        </button>
        <h1 className="text-xl font-black text-secondary italic uppercase tracking-tight font-serif">Leaderboard</h1>
      </header>

      <main className="max-w-2xl mx-auto px-6">
        {loading ? (
          <div className="py-24 flex flex-col items-center gap-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Loading Rankings...</p>
          </div>
        ) : (
          <>
            {/* Podium */}
            <div className="flex justify-center items-end gap-2 mb-12 mt-8">
              {podiumOrder.map((player: any) => {
                const isFirst = player.rank === 1;
                const height = isFirst ? 'h-32' : player.rank === 2 ? 'h-24' : 'h-20';
                const color = isFirst ? 'bg-[#375C53]' : player.rank === 2 ? 'bg-[#6A9C96]' : 'bg-[#A8C5BE]';
                
                return (
                  <div key={player.id} className="flex flex-col items-center w-24">
                    {isFirst && <span className="text-3xl mb-2">👑</span>}
                    <div className={`w-16 h-16 rounded-full ${AVATAR_COLORS[player.rank % 5]} border-4 ${isFirst ? 'border-yellow-400 scale-110' : 'border-white'} shadow-lg flex items-center justify-center text-white font-black text-xl mb-3`}>
                      {getInitials(player.name)}
                    </div>
                    <span className="text-xs font-black text-secondary italic mb-1 line-clamp-1">{player.name.split(' ')[0]}</span>
                    <span className="text-[10px] font-black text-primary mb-3">{player.total_score} PTS</span>
                    <div className={`w-full ${height} ${color} rounded-t-2xl flex items-start justify-center pt-4 shadow-inner`}>
                      <span className="text-white font-black text-xl italic">#{player.rank}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* List */}
            <div className="space-y-3">
              {rest.map((player, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={player.id} 
                  className="bg-white p-4 rounded-3xl shadow-sm border border-gray-50 flex items-center gap-4"
                >
                  <span className="w-8 text-xs font-black text-gray-300 italic">#{player.rank}</span>
                  <div className={`w-10 h-10 rounded-full ${AVATAR_COLORS[i % 5]} flex items-center justify-center text-white font-black text-xs`}>
                    {getInitials(player.name)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-black text-secondary italic leading-none mb-1">{player.name}</p>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                      Lv.{player.level || 1} · {player.total_quizzes || 0} Quizzes
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-[#375C53] italic leading-none">{player.total_score}</p>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">PTS</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
