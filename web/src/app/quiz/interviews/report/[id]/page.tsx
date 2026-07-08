'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Download,
  Trophy,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  BookOpen,
  PlayCircle,
  BarChart3,
  Video,
  User,
  Mail,
  Briefcase,
  Code2,
  Calendar
} from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';
import { apiService } from '@/services/api';
import Sidebar from '@/components/Sidebar';

export default function InterviewReportPage() {
  const router = useRouter();
  const params = useParams();
  const interviewId = params.id as string;

  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, [interviewId]);

  const fetchReport = async () => {
    try {
      const res = await apiService.getInterviewReport(interviewId);
      if (res.data) {
        setReport(res.data);
      }
    } catch (err) {
      console.error('Error fetching report:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-xs font-black text-gray-400 uppercase tracking-[0.3em]">Analyzing Interview...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-black text-secondary italic uppercase mb-2">Report Not Found</h1>
        <button onClick={() => router.back()} className="text-primary font-bold uppercase tracking-widest text-xs flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  const { interview, technologies, category, scores } = report;
  const qaData = JSON.parse(interview.allquestions || '[]');
  const aggregateScore = parseFloat(interview.aggregate_score || '0');
  const minutes = Math.floor(parseInt(interview.total_time_taken || '0') / 60);
  const seconds = parseInt(interview.total_time_taken || '0') % 60;

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      <Sidebar />

      <main className="flex-1 ml-72 p-8 lg:p-12">
        <div className="max-w-6xl mx-auto space-y-8 pb-20">

          {/* Header */}
          <div className="flex justify-between items-start">
            <div className="space-y-4">
              <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 hover:text-primary transition-colors">
                <ArrowLeft className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase tracking-widest">Back to History</span>
              </button>
              <div>
                <h1 className="text-4xl font-black text-secondary italic uppercase tracking-tighter leading-none mb-2">
                  Interview <span className="text-primary">Analysis</span>
                </h1>
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest">
                    ID: {interviewId}
                  </div>
                  <div className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(interview.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => window.print()}
              className="bg-primary text-white px-8 py-4 rounded-2xl font-black text-sm italic shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 no-print"
            >
              <Download className="w-5 h-5" />
              DOWNLOAD PDF
            </button>
          </div>

          <div className="grid grid-cols-12 gap-8">
            {/* Left Column: Summary & Scores */}
            <div className="col-span-12 lg:col-span-8 space-y-8">

              {/* Score OverView */}
              <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-gray-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8">
                  <BarChart3 className="w-32 h-32 text-gray-50 -mr-16 -mt-16" />
                </div>

                <div className="grid grid-cols-2 gap-12 relative z-10">
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Aggregate Score</p>
                      <h2 className="text-7xl font-black text-primary italic tracking-tighter leading-none">
                        {aggregateScore.toFixed(1)}<span className="text-3xl font-black text-primary/50">%</span>
                      </h2>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <p className="text-xs font-bold text-gray-500">
                          Answered <span className="text-secondary font-black">{qaData.filter((q: any) => q.answered).length}</span> of <span className="text-secondary font-black">{qaData.length}</span> questions correctly.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <p className="text-xs font-bold text-gray-500">
                          Total duration: <span className="text-secondary font-black">{minutes}m {seconds}s</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-50 p-4 rounded-3xl space-y-1">
                        <Trophy className="w-5 h-5 text-orange-500 mb-1" />
                        <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Questions</p>
                        <p className="text-xl font-black text-secondary italic leading-none">{qaData.length}</p>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-3xl space-y-1">
                        <Clock className="w-5 h-5 text-blue-500 mb-1" />
                        <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Skipped</p>
                        <p className="text-xl font-black text-secondary italic leading-none">{interview.questions_skipped || 0}</p>
                      </div>
                    </div>
                    <div className="bg-[#1A1A1A] text-white p-5 rounded-3xl mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Sparkles className="w-5 h-5 text-yellow-400" />
                        <p className="text-[10px] font-black uppercase tracking-widest">AI Verdict</p>
                      </div>
                      <span className="text-xs font-black italic text-emerald-400 uppercase">{aggregateScore >= 70 ? 'Strong Hire' : 'Good Potential'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Breakdown */}
              <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-8 border-b border-gray-50">
                  <h3 className="text-lg font-black text-secondary italic uppercase tracking-tight">Question Breakdown</h3>
                </div>
                <div className="p-4 space-y-4">
                  {qaData.map((item: any, i: number) => (
                    <div key={i} className="group p-6 rounded-[2rem] bg-gray-50/50 hover:bg-white border-2 border-transparent hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 transition-all">
                      <div className="flex gap-6">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${item.similarityScore >= 70 ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                          <span className="text-sm font-black italic">{item.similarityScore}%</span>
                        </div>
                        <div className="flex-1 space-y-4">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black text-primary uppercase tracking-[0.2em]">Question {i + 1}</span>
                              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{item.timeTaken}s duration</span>
                            </div>
                            <h4 className="font-bold text-secondary text-sm leading-relaxed">{item.realquestion}</h4>
                          </div>

                          <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Your Answer</p>
                              <div className="p-4 bg-white rounded-2xl border border-gray-100 text-xs text-gray-600 leading-relaxed italic">
                                {item.userAnswer || 'No response provided'}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Ideal Knowledge</p>
                              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 text-xs text-emerald-800 leading-relaxed">
                                {item.correctAnswer || 'Expert feedback available...'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Profile & Suggestions */}
            <div className="col-span-12 lg:col-span-4 space-y-8">

              {/* Profile Card */}
              <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 space-y-6">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="w-24 h-24 rounded-full bg-gray-50 p-1 border-4 border-primary/10 relative overflow-hidden">
                    <img
                      src="https://cdn-icons-png.flaticon.com/512/4140/4140048.png"
                      alt="Profile"
                      className="w-full h-full rounded-full object-cover grayscale opacity-80"
                    />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-secondary italic uppercase tracking-tight leading-none">{interview.user_name}</h3>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mt-1">{interview.user_role || 'Developer'}</p>
                  </div>
                </div>

                <div className="space-y-4 border-t border-gray-50 pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center">
                      <Mail className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Contact</p>
                      <p className="text-[10px] font-bold text-secondary truncate">{interview.email || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center">
                      <Briefcase className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Industry</p>
                      <p className="text-[10px] font-bold text-secondary truncate">{category?.name || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center">
                      <Code2 className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Tech Stack</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {technologies.map((t: any) => (
                          <span key={t.id} className="text-[8px] font-black bg-primary/10 text-primary px-2 py-0.5 rounded">
                            {t.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Training Roadmap */}
              <div className="bg-[#1A1A1A] rounded-[2.5rem] p-8 shadow-xl shadow-black/20 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -mr-16 -mt-16" />
                <h3 className="text-lg font-black italic uppercase tracking-tight mb-6 flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-yellow-400" />
                  Growth Roadmap
                </h3>

                <div className="space-y-6 relative z-10">
                  <div className="bg-white/5 border border-white/10 p-5 rounded-3xl space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary">Recommended Course</p>
                      <ExternalLink className="w-3 h-3 text-white/40" />
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                        <BookOpen className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-black leading-tight">Advanced {technologies[0]?.name || 'Development'}</p>
                        <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-1">Mastery Program</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-5 rounded-3xl space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-black uppercase tracking-widest text-blue-400">Tutorial Access</p>
                      <PlayCircle className="w-3 h-3 text-white/40" />
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                        <Video className="w-6 h-6 text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-black leading-tight">{technologies[0]?.name || 'Technical'} Concepts</p>
                        <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-1">Free Resource</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>

      <style jsx global>{`
        @media print {
          .no-print { display: none !important; }
          main { margin-left: 0 !important; padding: 0 !important; }
          .min-h-screen { background: white !important; }
          aside { display: none !important; }
        }
      `}</style>
    </div>
  );
}

const Sparkles = (props: any) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    <path d="M5 3v4" />
    <path d="M19 17v4" />
    <path d="M3 5h4" />
    <path d="M17 19h4" />
  </svg>
);
