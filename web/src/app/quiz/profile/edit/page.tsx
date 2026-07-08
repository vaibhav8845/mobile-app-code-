'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Camera, User, Lock, ChevronDown, ChevronRight, Loader2, CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { updateUser } from '@/store/authSlice';
import { apiService } from '@/services/api';

export default function EditProfilePage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, token } = useAppSelector((state) => state.auth);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !token) return;

    setLoading(true);
    try {
      // In a real app, we'd call the update profile API
      // const res = await apiService.updateProfile(token, { name, email });
      
      // Mock update
      setTimeout(() => {
        dispatch(updateUser({ ...user, name, email } as any));
        setSuccess(true);
        setLoading(false);
        setTimeout(() => setSuccess(false), 3000);
      }, 1000);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-app pb-20 font-sans">
      <header className="px-6 pt-10 pb-6 flex items-center gap-4 max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-secondary" />
        </button>
        <h1 className="text-xl font-black text-secondary italic uppercase tracking-tight font-serif">Edit Profile</h1>
      </header>

      <main className="max-w-2xl mx-auto px-6 space-y-6">
        {/* Avatar Section */}
        <div className="flex flex-col items-center py-4">
          <div className="relative group">
            <div className="w-28 h-28 rounded-full bg-primary p-1 shadow-xl overflow-hidden border-4 border-white">
              <img 
                src={user?.profile_image || "https://cdn-icons-png.flaticon.com/512/4140/4140048.png"} 
                alt="Avatar" 
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <button className="absolute bottom-0 right-0 w-10 h-10 bg-[#6A9C96] rounded-full flex items-center justify-center text-white border-4 border-white shadow-lg active:scale-90 transition-transform">
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleUpdateProfile} className="space-y-6">
          {/* Information Section */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100">
            <h3 className="text-sm font-black text-secondary uppercase tracking-widest mb-6">Profile Information</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                  <input 
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-gray-50 border-2 border-transparent focus:border-emerald-100 focus:bg-white rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold text-secondary outline-none transition-all"
                    placeholder="Enter your name"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Email Address</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                  <input 
                    type="email"
                    value={email}
                    disabled
                    className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold text-gray-400 outline-none opacity-60 cursor-not-allowed"
                    placeholder="Email address"
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-[#6A9C96] text-white py-4 rounded-2xl mt-8 font-black text-sm uppercase tracking-widest shadow-lg shadow-[#6A9C96]/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : success ? <CheckCircle2 className="w-4 h-4" /> : null}
              {success ? 'Saved!' : 'Save Changes'}
            </button>
          </div>

          {/* Password Section */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100">
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="w-full flex items-center justify-between group"
            >
              <h3 className="text-sm font-black text-secondary uppercase tracking-widest">Change Password</h3>
              <ChevronDown className={`w-5 h-5 text-gray-300 transition-transform ${showPassword ? 'rotate-180' : ''}`} />
            </button>
            
            <AnimatePresence>
              {showPassword && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="pt-8 space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Current Password</label>
                      <input 
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full bg-gray-50 border-2 border-transparent focus:border-red-100 focus:bg-white rounded-2xl px-4 py-3.5 text-sm font-bold text-secondary outline-none transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">New Password</label>
                      <input 
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-gray-50 border-2 border-transparent focus:border-red-100 focus:bg-white rounded-2xl px-4 py-3.5 text-sm font-bold text-secondary outline-none transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Confirm New Password</label>
                      <input 
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-gray-50 border-2 border-transparent focus:border-red-100 focus:bg-white rounded-2xl px-4 py-3.5 text-sm font-bold text-secondary outline-none transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                    
                    <button 
                      type="button"
                      className="w-full bg-[#D8604C] text-white py-4 rounded-2xl mt-4 font-black text-sm uppercase tracking-widest shadow-lg shadow-[#D8604C]/20 active:scale-[0.98] transition-all"
                    >
                      Update Password
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </form>
      </main>
    </div>
  );
}
