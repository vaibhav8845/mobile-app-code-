import Link from "next/link";
import { PlayCircle, Award, Users, BookOpen } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F5F2EA] flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full space-y-8">
        <div className="flex flex-col items-center">
          <div className="w-24 h-24 bg-primary rounded-[2rem] flex items-center justify-center shadow-2xl shadow-primary/30 mb-6 rotate-6 hover:rotate-0 transition-transform duration-300">
            <Award className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-black italic text-gray-900 tracking-tighter mb-2">
            Interview<span className="text-primary">Axis</span>
          </h1>
          <p className="text-gray-400 font-bold uppercase tracking-[0.2em] text-xs">
            Master your destiny
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col items-center gap-2">
            <Users className="w-6 h-6 text-emerald-500" />
            <span className="text-xs font-black italic text-gray-900">50K+ Users</span>
          </div>
          <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col items-center gap-2">
            <BookOpen className="w-6 h-6 text-blue-500" />
            <span className="text-xs font-black italic text-gray-900">1000+ Topics</span>
          </div>
        </div>

        <div className="space-y-4">
          <Link 
            href="/quiz"
            className="block w-full bg-primary text-white py-5 rounded-3xl font-black text-lg italic shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
          >
            GET STARTED 🚀
          </Link>
          <p className="text-gray-400 text-sm font-medium italic">
            Play quizzes, win rewards, and ace your interviews.
          </p>
        </div>
      </div>
    </div>
  );
}
