'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Share2, Users, Play, LogOut, Loader2, Copy, Check } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { roomApi } from '@/services/quiz/roomApi';
import roomWebSocket from '@/services/quiz/roomWebSocket';

interface RoomLobbyProps {
  room: any;
  userId: string;
  onGameStart: (gameData: any) => void;
  onLeave: () => void;
}

export default function RoomLobby({ room, userId, onGameStart, onLeave }: RoomLobbyProps) {
  const { tr } = useLang();
  const [players, setPlayers] = useState<any[]>(room.players || []);
  const [isHost, setIsHost] = useState(room.host_id === parseInt(userId));
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    roomWebSocket.connect(room.code, (event, data) => {
      if (event === 'RoomUpdated') {
        setPlayers(data.room.players || []);
        setIsHost(data.room.host_id === parseInt(userId));
      } else if (event === 'GameStarted') {
        onGameStart(data);
      } else if (event === 'RoomClosed') {
        onLeave();
      }
    });

    return () => roomWebSocket.disconnect();
  }, [room.code]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartGame = async () => {
    setLoading(true);
    try {
      await roomApi.start(room.code);
    } catch (err) {
      console.error('Failed to start game:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = async () => {
    try {
      await roomApi.leave(room.code);
      onLeave();
    } catch (err) {
      onLeave();
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 py-10 px-4">
      {/* Room Header */}
      <div className="text-center space-y-2">
        <div className="inline-block bg-primary/10 text-primary px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-primary/10">
          {room.type === 'private' ? '🔒 Private Room' : '🌐 Public Room'}
        </div>
        <h2 className="text-4xl font-black text-secondary italic uppercase tracking-tighter leading-none">
          {tr.roomLobbyTitle || 'Battle Lobby'}
        </h2>
        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{room.category_name}</p>
      </div>

      {/* Code Card */}
      <div className="bg-white rounded-[3rem] p-8 shadow-2xl shadow-primary/5 border border-gray-50 flex flex-col items-center space-y-6">
        <div className="space-y-1 text-center">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">{tr.roomCodeLabel || 'INVITE CODE'}</p>
          <div className="flex items-center gap-3">
            <span className="text-5xl font-black text-primary tracking-[0.2em] italic uppercase">{room.code}</span>
            <button 
              onClick={handleCopyCode}
              className="p-3 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-colors"
            >
              {copied ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5 text-gray-400" />}
            </button>
          </div>
        </div>

        <div className="flex gap-4 w-full">
          <button className="flex-1 bg-primary text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/20 flex items-center justify-center gap-2 active:scale-95 transition-all">
            <Share2 className="w-4 h-4" />
            Share Code
          </button>
        </div>
      </div>

      {/* Players List */}
      <div className="bg-white/50 backdrop-blur-md rounded-[3rem] p-8 border border-white/50 shadow-sm space-y-6">
        <div className="flex justify-between items-center px-2">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-secondary" />
            <span className="text-xs font-black text-secondary uppercase tracking-widest">
              {tr.playersLabel || 'Challengers'} ({players.length}/10)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Live</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {players.map((player, i) => (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              key={player.id} 
              className="flex items-center gap-4 bg-white p-4 rounded-3xl border border-gray-100 shadow-sm group"
            >
              <div className="w-12 h-12 rounded-2xl bg-background-app flex items-center justify-center relative overflow-hidden">
                <img 
                  src={player.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.name}`} 
                  alt={player.name}
                  className="w-full h-full object-cover"
                />
                {player.id === room.host_id && (
                  <div className="absolute top-0 right-0 bg-yellow-400 p-0.5 rounded-bl-lg shadow-sm">
                    <span className="text-[8px]">👑</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-secondary italic truncate uppercase leading-none mb-1">
                  {player.name} {player.id === parseInt(userId) && <span className="text-primary text-[9px] not-italic opacity-60 ml-1">You</span>}
                </p>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Ready to battle</p>
              </div>
            </motion.div>
          ))}
          {Array.from({ length: Math.max(0, 4 - players.length) }).map((_, i) => (
            <div key={`empty-${i}`} className="border-2 border-dashed border-gray-100 rounded-3xl p-4 flex items-center gap-4 opacity-50">
              <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center">
                <Users className="w-6 h-6 text-gray-200" />
              </div>
              <div className="flex-1">
                <div className="h-2 w-20 bg-gray-50 rounded-full mb-2" />
                <div className="h-1.5 w-12 bg-gray-50 rounded-full" />
              </div>
            </div>
          ))}
        </div>

        {isHost ? (
          <button 
            onClick={handleStartGame}
            disabled={players.length < 1 || loading}
            className="w-full bg-emerald-500 text-white py-5 rounded-[2rem] font-black text-sm italic uppercase tracking-widest shadow-xl shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
              <>
                <Play className="w-5 h-5 fill-white" />
                Start Battle
              </>
            )}
          </button>
        ) : (
          <div className="bg-gray-50 p-5 rounded-[2rem] text-center border border-gray-100">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] animate-pulse">
              Waiting for host to start...
            </p>
          </div>
        )}

        <button 
          onClick={handleLeave}
          className="w-full text-red-500 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-red-50 py-3 rounded-2xl transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Leave Lobby
        </button>
      </div>
    </div>
  );
}
