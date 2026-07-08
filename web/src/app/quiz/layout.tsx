import React from 'react';
import Sidebar from '@/components/Sidebar';

export default function QuizLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#F5F2EA]">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>
      
      {/* Main Content Area */}
      <main className="flex-1 lg:ml-72 min-h-screen relative">
        {children}
      </main>
    </div>
  );
}
