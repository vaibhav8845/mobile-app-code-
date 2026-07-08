'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, ArrowLeft, PlayCircle, Grid3X3, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiService } from '@/services/api';
import BottomNav from '@/components/BottomNav';
import { useLang } from '@/context/LanguageContext';

const COLORS = [
  { bgColor: 'bg-[#FCE4B3]', shadowColor: 'border-[#E6C687]' },
  { bgColor: 'bg-[#E0D4F5]', shadowColor: 'border-[#C4B2DF]' },
  { bgColor: 'bg-[#FDC4B4]', shadowColor: 'border-[#E29E8A]' },
  { bgColor: 'bg-[#BDE0DE]', shadowColor: 'border-[#9AC1BF]' },
  { bgColor: 'bg-[#FFE5E5]', shadowColor: 'border-[#FFCCCC]' },
  { bgColor: 'bg-[#E5F3FF]', shadowColor: 'border-[#CCE7FF]' },
];

export default function CategoriesPage() {
  const router = useRouter();
  const { tr } = useLang();
  const [categories, setCategories] = useState<any[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllCategories = async () => {
      try {
        setLoading(true);
        // We fetch a broad set of categories
        const res = await apiService.getCategories();
        const data = Array.isArray(res.data) ? res.data : [];
        setCategories(data);
        setFilteredCategories(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllCategories();
  }, []);

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setFilteredCategories(categories);
    } else {
      const filtered = categories.filter(c => 
        (c.title || c.name || '').toLowerCase().includes(q.toLowerCase())
      );
      setFilteredCategories(filtered);
    }
  };

  return (
    <div className="min-h-screen bg-background-app pb-32 font-sans">
      <header className="px-6 lg:px-12 pt-10 pb-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-6">
          <button onClick={() => router.push('/quiz')} className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border border-gray-50 hover:scale-110 transition-transform">
            <ArrowLeft className="w-6 h-6 text-secondary" />
          </button>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] leading-none mb-1">Browse</p>
            <h1 className="text-3xl font-black text-secondary italic uppercase tracking-tight font-serif">All Categories</h1>
          </div>
        </div>
        <div className="bg-[#375C53] text-white px-6 py-3 rounded-2xl shadow-xl shadow-[#375C53]/20 flex items-center gap-4">
          <div className="text-right border-r border-white/20 pr-4">
            <span className="text-2xl font-black leading-none block">{filteredCategories.length}</span>
            <span className="text-[8px] font-black uppercase tracking-widest opacity-70">Total Topics</span>
          </div>
          <Grid3X3 className="w-6 h-6 opacity-50" />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 space-y-10">
        {/* Search Bar */}
        <div className="relative group max-w-2xl mx-auto">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-300 group-focus-within:text-primary transition-colors" />
          <input 
            type="text" 
            placeholder="Search across all categories..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-white border-2 border-transparent focus:border-primary/20 rounded-[2rem] pl-16 pr-14 py-6 text-base font-bold placeholder:text-gray-300 focus:outline-none transition-all shadow-xl shadow-gray-900/5"
          />
          {searchQuery && (
            <button onClick={() => handleSearch('')} className="absolute right-6 top-1/2 -translate-y-1/2">
              <X className="w-5 h-5 text-gray-300 hover:text-secondary" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-32 flex flex-col items-center gap-6">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em]">Loading Topics...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="py-32 flex flex-col items-center text-center">
            <span className="text-8xl mb-8">📭</span>
            <h3 className="text-3xl font-black text-secondary italic uppercase tracking-tight">No Results Found</h3>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mt-4">Try different keywords or browse types</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 pb-20">
            {filteredCategories.map((item, i) => {
              const colorSet = COLORS[i % COLORS.length];
              const title = item.title || item.name || 'Category';
              return (
                <motion.button
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  key={item.id}
                  onClick={() => router.push(`/quiz/play?categoryId=${item.id}&categoryName=${encodeURIComponent(title)}`)}
                  className={`${colorSet.bgColor} ${colorSet.shadowColor} border-b-[6px] p-6 rounded-[2.5rem] flex flex-col items-center relative overflow-hidden group active:translate-y-1 active:border-b-0 transition-all shadow-xl shadow-black/5`}
                >
                  <div className="absolute top-4 left-4 bg-white/40 backdrop-blur-sm px-2.5 py-1 rounded-xl text-[10px] font-black text-secondary/60">
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  
                  <div className="w-16 h-16 bg-white/50 backdrop-blur-md rounded-[1.5rem] flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                    <span className="text-3xl">{item.icon || '🧠'}</span>
                  </div>
                  
                  <h4 className="font-black text-secondary text-sm text-center italic mb-6 leading-tight line-clamp-2 min-h-[2.5rem] uppercase tracking-tighter">
                    {title}
                  </h4>
                  
                  <div className="bg-white/60 backdrop-blur-sm px-6 py-2 rounded-full flex items-center gap-2 shadow-sm">
                    <PlayCircle className="w-4 h-4 text-[#375C53]" />
                    <span className="text-[10px] font-black text-[#375C53] uppercase tracking-widest">Play</span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
