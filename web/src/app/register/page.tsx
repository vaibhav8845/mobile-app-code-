'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  User,
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  UserPlus, 
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiService } from '@/services/api';
import { useAppDispatch } from '@/store/hooks';
import { loginSuccess } from '@/store/authSlice';

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await apiService.register({ name, email, password });
      const data = res.data;

      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        dispatch(loginSuccess({ 
          user: data.user, 
          token: data.token,
          password: password 
        }));

        setSuccess(true);
        setTimeout(() => {
          router.push('/quiz');
        }, 1500);
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Registration failed. Try a different email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-app flex items-center justify-center p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[2.5rem] p-10 shadow-2xl shadow-primary/5 border border-gray-100"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-20 h-20 bg-primary rounded-[2rem] flex items-center justify-center mb-6 shadow-xl shadow-primary/20">
            <span className="text-4xl text-white">✍️</span>
          </div>
          <h1 className="text-3xl font-black text-secondary italic uppercase tracking-tight leading-none mb-2 font-serif">
            Create Account
          </h1>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
            Join the InterviewAxis community
          </p>
        </div>

        {success && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-emerald-50 text-emerald-700 p-4 rounded-2xl flex items-center gap-3 mb-6 border border-emerald-100"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-xs font-black uppercase tracking-widest leading-none">Account Created! Redirecting...</span>
          </motion.div>
        )}

        {error && (
          <motion.div 
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-red-50 text-red-700 p-4 rounded-2xl flex items-center gap-3 mb-6 border border-red-100"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-xs font-bold leading-tight">{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleRegister} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-secondary uppercase tracking-[0.2em] ml-2">Full Name</label>
            <div className="relative group">
              <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-primary transition-colors" />
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full bg-background-input border-2 border-gray-100 rounded-2xl py-4 pl-14 pr-5 text-sm font-bold text-secondary placeholder:text-gray-400 focus:border-primary focus:outline-none transition-all shadow-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-secondary uppercase tracking-[0.2em] ml-2">Email Address</label>
            <div className="relative group">
              <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-primary transition-colors" />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full bg-background-input border-2 border-gray-100 rounded-2xl py-4 pl-14 pr-5 text-sm font-bold text-secondary placeholder:text-gray-400 focus:border-primary focus:outline-none transition-all shadow-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-secondary uppercase tracking-[0.2em] ml-2">Password</label>
            <div className="relative group">
              <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-primary transition-colors" />
              <input 
                type={showPassword ? 'text' : 'password'} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full bg-background-input border-2 border-gray-100 rounded-2xl py-4 pl-14 pr-14 text-sm font-bold text-secondary placeholder:text-gray-400 focus:border-primary focus:outline-none transition-all shadow-sm"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-primary transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading || success}
            className="w-full bg-primary text-white py-4 rounded-2xl font-black text-sm italic uppercase tracking-widest shadow-xl shadow-primary/20 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-10 flex flex-col items-center gap-6">
          <div className="flex items-center gap-4 w-full">
            <div className="h-[1px] bg-gray-100 flex-1" />
            <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">or</span>
            <div className="h-[1px] bg-gray-100 flex-1" />
          </div>
          
          <button 
            onClick={() => router.push('/login')}
            className="flex items-center gap-2 group"
          >
            <span className="text-xs font-bold text-gray-400">Already have an account?</span>
            <span className="text-xs font-black text-primary uppercase tracking-widest group-hover:underline decoration-2 underline-offset-4">Sign In</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
