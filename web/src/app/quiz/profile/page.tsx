'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Shield, LogOut, ChevronRight, Award, Clock, Star, ArrowLeft } from 'lucide-react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { logout } from '@/store/authSlice';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';

export default function ProfilePage() {
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    dispatch(logout());
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-background-app pb-20 font-sans">
      <header className="px-6 pt-10 pb-6 flex items-center gap-4 max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-secondary" />
        </button>
        <h1 className="text-xl font-black text-secondary italic uppercase tracking-tight">My Profile</h1>
      </header>

      <main className="max-w-2xl mx-auto px-6 space-y-6">
        {/* Profile Card */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-primary p-1 shadow-xl mb-4">
            <img 
              src={user?.profile_image || "https://cdn-icons-png.flaticon.com/512/4140/4140048.png"} 
              alt="Avatar" 
              className="w-full h-full rounded-full object-cover border-4 border-white"
            />
          </div>
          <h2 className="text-2xl font-black text-secondary italic leading-none mb-1">{user?.name}</h2>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{user?.email}</p>
          
          <div className="flex gap-4 mt-8 w-full">
            <div className="flex-1 bg-emerald-50 p-4 rounded-2xl flex flex-col items-center">
              <span className="text-lg font-black text-emerald-600 italic leading-none">24</span>
              <span className="text-[9px] font-black text-emerald-600/60 uppercase tracking-widest mt-1">Quiz Play</span>
            </div>
            <div className="flex-1 bg-orange-50 p-4 rounded-2xl flex flex-col items-center">
              <span className="text-lg font-black text-orange-600 italic leading-none">1.2k</span>
              <span className="text-[9px] font-black text-orange-600/60 uppercase tracking-widest mt-1">Points</span>
            </div>
            <div className="flex-1 bg-blue-50 p-4 rounded-2xl flex flex-col items-center">
              <span className="text-lg font-black text-blue-600 italic leading-none">#12</span>
              <span className="text-[9px] font-black text-blue-600/60 uppercase tracking-widest mt-1">Rank</span>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100 overflow-hidden">
          <div className="space-y-1">
            {[
              { icon: User, label: 'Edit Profile', color: 'text-blue-500', path: '/quiz/profile/edit' },
            ].map((item, i) => (
              <button 
                key={i} 
                onClick={() => item.path !== '#' && router.push(item.path)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50 rounded-2xl transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center group-hover:scale-110 transition-transform`}>
                    <item.icon className={`w-5 h-5 ${item.color}`} />
                  </div>
                  <span className="text-sm font-bold text-secondary uppercase tracking-widest">{item.label}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300" />
              </button>
            ))}
          </div>
          
          <div className="h-[1px] bg-gray-100 my-4 mx-4" />
          
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-between p-4 hover:bg-red-50 rounded-2xl transition-colors group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                <LogOut className="w-5 h-5 text-red-500" />
              </div>
              <span className="text-sm font-bold text-red-500 uppercase tracking-widest">Logout</span>
            </div>
            <ChevronRight className="w-5 h-5 text-red-200" />
          </button>
        </div>
      </main>
    </div>
  );
}
