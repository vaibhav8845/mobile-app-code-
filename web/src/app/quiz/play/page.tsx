'use client';

import { Suspense } from 'react';
import QuizPlayer from '@/components/QuizPlayer';
import { Loader2 } from 'lucide-react';

export default function QuizPlayPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#F5F2EA] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <h2 className="text-xl font-black italic text-gray-900">Preparing Quiz...</h2>
      </div>
    }>
      <QuizPlayer />
    </Suspense>
  );
}
