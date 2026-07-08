'use client';

import React from 'react';
import { Home, LayoutGrid, Trophy, User } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  const NAV_ITEMS = [
    { icon: Home, label: 'Home', path: '/quiz' },
    { icon: LayoutGrid, label: 'Browse', path: '/quiz/categories' },
    { icon: Trophy, label: 'Leaderboard', path: '/quiz/leaderboard' },
    { icon: User, label: 'Profile', path: '/quiz/profile' },
  ];

  return (
    <div className="fixed bottom-6 left-0 right-0 px-6 z-50 lg:hidden">
      <nav className="bg-white rounded-[2.5rem] p-2 flex justify-between items-center shadow-2xl max-w-lg mx-auto border border-gray-100">
        {NAV_ITEMS.map((item, i) => {
          const isActive = pathname === item.path || (item.path === '/quiz' && pathname === '/quiz/play');
          return (
            <button 
              key={i} 
              onClick={() => router.push(item.path)}
              className={`flex items-center justify-center transition-all duration-300 relative ${
                isActive ? 'bg-[#375C53] rounded-2xl px-5 py-2.5 shadow-lg shadow-[#375C53]/20' : 'flex-1 p-3'
              }`}
            >
              <div className="flex items-center gap-2">
                <item.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                {isActive && (
                  <span className="text-white text-[10px] font-black uppercase tracking-widest whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
