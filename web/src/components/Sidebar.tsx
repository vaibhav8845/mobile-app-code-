'use client';

import React from 'react';
import { Home, LayoutGrid, Trophy, User, LogOut, ChevronRight, MessageSquare, CreditCard, Settings } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/authSlice';

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  const NAV_ITEMS = [
    { icon: Home, label: 'Dashboard', path: '/quiz', description: 'Quiz Overview' },
    { icon: LayoutGrid, label: 'Browse', path: '/quiz/categories', description: 'All Topics' },
    { icon: Trophy, label: 'Leaderboard', path: '/quiz/leaderboard', description: 'Top Performers' },
    { icon: MessageSquare, label: 'Interviews', path: '/quiz/interviews', description: 'Video Analysis' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    dispatch(logout());
    router.push('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-72 bg-white border-r border-gray-100 flex flex-col z-[100] shadow-sm">
      {/* Logo Section */}
      <div className="p-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-[#375C53] rounded-xl flex items-center justify-center shadow-lg shadow-[#375C53]/20">
            <LayoutGrid className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-black text-secondary italic tracking-tighter uppercase">Interview<span className="text-[#375C53]">Axis</span></h1>
        </div>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] ml-1">Quiz Platform</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-2">
        {NAV_ITEMS.map((item, i) => {
          const isActive = pathname === item.path;
          return (
            <button
              key={i}
              onClick={() => router.push(item.path)}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 group text-left ${isActive ? 'bg-[#375C53] shadow-lg shadow-[#375C53]/20' : 'hover:bg-gray-50'
                }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-[#375C53]'}`} />
              <div>
                <p className={`text-sm font-black uppercase tracking-widest ${isActive ? 'text-white' : 'text-secondary'}`}>
                  {item.label}
                </p>
                <p className={`text-[9px] font-bold ${isActive ? 'text-white/60' : 'text-gray-400'}`}>
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-4 mt-auto">
        <div className="bg-gray-50 rounded-[2rem] p-4 flex flex-col gap-4">
          <button
            onClick={() => router.push('/quiz/profile')}
            className="flex items-center gap-3 group text-left"
          >
            <div className="w-12 h-12 rounded-full border-2 border-white shadow-md overflow-hidden bg-white">
              <img
                src={user?.profile_image || "https://cdn-icons-png.flaticon.com/512/4140/4140048.png"}
                alt="User"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-black text-secondary italic truncate uppercase">{user?.name}</p>
              <p className="text-[9px] font-bold text-gray-400 truncate uppercase tracking-widest">{user?.email}</p>
            </div>
            <Settings className="w-4 h-4 text-gray-300 group-hover:text-[#375C53] transition-colors" />
          </button>

          <button
            onClick={handleLogout}
            className="w-full bg-white text-red-500 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-sm hover:bg-red-50 transition-colors border border-red-50 flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
