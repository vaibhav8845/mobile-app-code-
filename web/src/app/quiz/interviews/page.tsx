'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  MessageSquare, 
  ChevronRight, 
  Calendar, 
  Award, 
  Search,
  Clock,
  PlayCircle,
  BarChart3,
  Loader2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiService } from '@/services/api';
import Sidebar from '@/components/Sidebar';

export default function InterviewHistoryPage() {
  const router = useRouter();
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const res = await apiService.getInterviews();
      if (res.data && Array.isArray(res.data.data)) {
        setInterviews(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching interviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredInterviews = interviews.filter(item => 
    item.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.interview_id?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      <Sidebar />
      
      <main className="flex-1 ml-72 p-8 lg:p-12">
        <div className="max-w-6xl mx-auto space-y-8">
          
          {/* Header */}
          <div className="flex justify-between items-end">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
                <BarChart3 className="w-3 h-3" />
                Performance Analytics
              </div>
              <h1 className="text-4xl font-black text-secondary italic uppercase tracking-tighter leading-none">
                Interview <span className="text-primary">Reports</span>
              </h1>
            </div>

            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
              <input 
                type="text"
                placeholder="Search interviews..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white border-2 border-gray-100 rounded-2xl pl-12 pr-6 py-3.5 text-sm font-bold w-80 focus:border-primary focus:outline-none transition-all shadow-sm"
              />
            </div>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-5">
              <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center">
                <PlayCircle className="w-7 h-7 text-emerald-600" />
              </div>
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Interviews</p>
                <p className="text-2xl font-black text-secondary italic leading-none">{interviews.length}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-5">
              <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center">
                <Award className="w-7 h-7 text-orange-600" />
              </div>
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Average Score</p>
                <p className="text-2xl font-black text-secondary italic leading-none">
                  {interviews.length > 0 
                    ? Math.round(interviews.reduce((acc, curr) => acc + parseFloat(curr.aggregate_score || 0), 0) / interviews.length)
                    : 0}%
                </p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-5">
              <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center">
                <Clock className="w-7 h-7 text-blue-600" />
              </div>
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Recent Activity</p>
                <p className="text-2xl font-black text-secondary italic leading-none">
                  {interviews.length > 0 ? new Date(interviews[0].created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Table / List */}
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-8 border-bottom border-gray-50 flex justify-between items-center">
              <h3 className="text-lg font-black text-secondary italic uppercase tracking-tight">History Log</h3>
              <div className="bg-gray-50 px-4 py-1.5 rounded-full">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Showing {filteredInterviews.length} results</span>
              </div>
            </div>

            <div className="px-8 pb-8">
              {loading ? (
                <div className="py-20 flex flex-col items-center gap-4">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Loading records...</p>
                </div>
              ) : filteredInterviews.length > 0 ? (
                <div className="space-y-3">
                  {filteredInterviews.map((item, i) => (
                    <motion.button
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      key={item.interview_id}
                      onClick={() => router.push(`/quiz/interviews/report/${item.interview_id}`)}
                      className="w-full group flex items-center gap-6 p-5 rounded-3xl bg-gray-50/50 border-2 border-transparent hover:border-primary hover:bg-white hover:shadow-xl hover:shadow-primary/5 transition-all text-left"
                    >
                      <div className="w-16 h-16 bg-white rounded-2xl flex flex-col items-center justify-center border border-gray-100 shadow-sm group-hover:scale-110 transition-transform">
                        <span className="text-[10px] font-black text-primary uppercase leading-none mb-1">
                          {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short' })}
                        </span>
                        <span className="text-xl font-black text-secondary leading-none">
                          {new Date(item.created_at).getDate()}
                        </span>
                      </div>

                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-secondary text-lg italic uppercase tracking-tight">
                            ID: {item.interview_id}
                          </h4>
                          <div className="bg-primary/10 text-primary px-2 py-0.5 rounded text-[8px] font-black uppercase">
                            Analysis Ready
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1 text-primary">
                            <MessageSquare className="w-3 h-3" />
                            Technical Review
                          </span>
                        </div>
                      </div>

                      <div className="text-right space-y-1 pr-4">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Aggregate Score</p>
                        <p className={`text-2xl font-black italic leading-none ${parseFloat(item.aggregate_score) >= 70 ? 'text-emerald-600' : 'text-orange-600'}`}>
                          {item.aggregate_score}%
                        </p>
                      </div>

                      <div className="w-12 h-12 rounded-2xl bg-white border border-gray-100 flex items-center justify-center group-hover:bg-primary group-hover:border-primary transition-all shadow-sm">
                        <ChevronRight className="w-6 h-6 text-gray-300 group-hover:text-white transition-colors" />
                      </div>
                    </motion.button>
                  ))}
                </div>
              ) : (
                <div className="py-20 flex flex-col items-center gap-4 bg-gray-50/50 rounded-[2rem]">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm">
                    <Search className="w-10 h-10 text-gray-200" />
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-black text-secondary italic uppercase">No records found</p>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Try adjusting your search criteria</p>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
