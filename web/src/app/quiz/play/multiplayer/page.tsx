'use client';

import React, { Suspense } from 'react';
import MultiplayerQuizPlayer from '@/components/MultiplayerQuizPlayer';
import RoomQuizPlayer from '@/components/RoomQuizPlayer';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

function GameRouter() {
  const searchParams = useSearchParams();
  const isRoom = searchParams.get('isRoom') === 'true';

  if (isRoom) {
    return <RoomQuizPlayer />;
  }

  return <MultiplayerQuizPlayer />;
}

export default function MultiplayerPlayPage() {
  return (
    <main className="min-h-screen bg-background-app">
      <Suspense fallback={
        <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
          <h2 className="text-xl font-black italic text-secondary uppercase tracking-widest">Entering Battlefield...</h2>
        </div>
      }>
        <GameRouter />
      </Suspense>
    </main>
  );
}
