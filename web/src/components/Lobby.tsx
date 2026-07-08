'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Copy, Play, ArrowLeft, Loader2, User, Crown, ShieldCheck } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { roomApi } from '@/services/quiz/roomApi';
import roomWebSocket from '@/services/quiz/roomWebSocket';

interface LobbyProps {
  room: any;
  userId: string;
  onGameStart: (room: any) => void;
  onBack: () => void;
}

export default function Lobby({ room: initialRoom, userId, onGameStart, onBack }: LobbyProps) {
  const { tr } = useLang();
  const [room, setRoom] = useState(initialRoom);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const isHost = String(room.host_id) === String(userId);

  useEffect(() => {
    // Connect to Room WebSocket
    roomWebSocket.connect(room.code, (event, data) => {
      console.log('📡 Lobby Event:', event, data);
      
      if (event === 'RoomUpdated' || event === 'room.updated') {
        setRoom(data.room || data);
      }
      
      if (event === 'GameStarted' || event === 'game.started') {
        onGameStart(data.room || room);
      }
    });

    return () => {
      roomWebSocket.disconnect();
    };
  }, [room.code]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartGame = async () => {
    if (!isHost) return;
    setLoading(true);
    try {
      await roomApi.start(room.code);
      // WebSocket will trigger onGameStart for everyone
    } catch (err) {
      console.error('Failed to start game:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = async () => {
    try {
      await roomApi.leave(room.code);
      onBack();
    } catch (err) {
      onBack();
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-8 py-4">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={handleLeave} 
          className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100 hover:scale-105 active:scale-95 transition-all"
        >
          <ArrowLeft className="w-5 h-5 text-primary" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.2em]">Live Lobby</span>
          </div>
          <h3 className="text-2xl font-black text-secondary italic uppercase tracking-tighter leading-none">
            {room.category} Room
          </h3>
        </div>
      </div>

      {/* Code Card */}
      <div className="bg-white rounded-[3rem] p-8 shadow-2xl shadow-primary/5 border border-gray-50 flex flex-col items-center text-center space-y-6">
        <div className="space-y-1">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em]">ROOM ACCESS CODE</p>
          <div className="flex items-center gap-4">
            <h2 className="text-5xl font-black text-secondary tracking-[0.2em] italic">{room.code}</h2>
            <button 
              onClick={handleCopyCode}
              className={`p-3 rounded-2xl transition-all ${copied ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-50 text-gray-400 hover:text-primary'}`}
            >
              <Copy className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="w-full h-[1px] bg-gray-100" />

        <div className="flex items-center gap-8">
          <div className="text-center">
            <p className="text-2xl font-black text-secondary italic leading-none">{room.players?.length || 1}</p>
            <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mt-1">Players</p>
          </div>
          <div className="w-[1px] h-8 bg-gray-100" />
          <div className="text-center">
            <p className="text-2xl font-black text-secondary italic leading-none">{room.max_players || 10}</p>
            <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mt-1">Limit</p>
          </div>
          <div className="w-[1px] h-8 bg-gray-100" />
          <div className="text-center">
            <p className="text-2xl font-black text-primary italic leading-none uppercase">{room.quiz_type || 'Tech'}</p>
            <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mt-1">Mode</p>
          </div>
        </div>
      </div>

      {/* Players List */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-2">
          <Users className="w-4 h-4 text-primary" />
          <span className="text-[10px] font-black text-secondary uppercase tracking-[0.2em]">Joined Challengers</span>
        </div>
        
        <div className="grid grid-cols-1 gap-3">
          {room.players?.map((player: any, idx: number) => (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              key={player.id}
              className="bg-white p-4 rounded-3xl border border-gray-50 shadow-sm flex items-center gap-4 group hover:border-primary/20 transition-all"
            >
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-gray-50 p-0.5 border-2 border-white shadow-sm overflow-hidden">
                  <img 
                    src={player.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.name}`} 
                    className="w-full h-full object-cover rounded-[0.8rem]"
                    alt={player.name}
                  />
                </div>
                {String(player.id) === String(room.host_id) && (
                  <div className="absolute -top-2 -right-2 bg-yellow-400 text-white p-1 rounded-lg shadow-sm border-2 border-white">
                    <Crown className="w-3 h-3" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-black text-secondary italic uppercase tracking-tight">{player.name}</h4>
                  {String(player.id) === String(userId) && (
                    <span className="bg-primary/10 text-primary text-[8px] font-black px-2 py-0.5 rounded-full uppercase">You</span>
                  )}
                </div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Ready for battle</p>
              </div>
              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
            </motion.div>
          ))}
          
          {/* Waiting slots */}
          {Array.from({ length: Math.max(0, 2 - (room.players?.length || 0)) }).map((_, i) => (
            <div key={`empty-${i}`} className="bg-gray-50/50 border-2 border-dashed border-gray-100 p-4 rounded-3xl flex items-center gap-4 opacity-50">
              <div className="w-12 h-12 rounded-2xl bg-white border-2 border-white shadow-sm flex items-center justify-center">
                <User className="w-5 h-5 text-gray-200" />
              </div>
              <div className="flex-1">
                <div className="h-3 w-24 bg-gray-200 rounded-full animate-pulse" />
                <div className="h-2 w-16 bg-gray-100 rounded-full mt-2 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Action Button */}
      {isHost ? (
        <button 
          onClick={handleStartGame}
          disabled={loading || (room.players?.length || 0) < 2}
          className={`w-full py-5 rounded-[2rem] flex items-center justify-center gap-3 transition-all ${
            (room.players?.length || 0) >= 2 
              ? 'bg-primary text-white shadow-2xl shadow-primary/20 hover:scale-[1.02] active:scale-95' 
              : 'bg-gray-100 text-gray-400'
          }`}
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <Play className="w-5 h-5 fill-current" />
              <span className="text-sm font-black uppercase tracking-[0.2em]">Ignite Battle</span>
            </>
          )}
        </button>
      ) : (
        <div className="bg-primary/5 p-6 rounded-[2rem] border border-primary/10 flex items-center gap-4">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
          </div>
          <p className="text-[10px] font-black text-secondary uppercase tracking-widest leading-tight">
            Waiting for <span className="text-primary">{room.players?.find((p: any) => String(p.id) === String(room.host_id))?.name || 'host'}</span> to start the battle...
          </p>
        </div>
      )}
    </div>
  );
}
