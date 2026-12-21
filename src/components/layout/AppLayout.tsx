import React from 'react';
import { Header } from './Header';
import { BreakingNewsBanner } from './BreakingNewsBanner';
import { CategoryNavBar } from './CategoryNavBar';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { LoginPromptModal, ToastContainer } from '../common/States';

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F5] dark:bg-[#121212] text-[#141A15] dark:text-[#EEF2EC]">
      <Header />
      <BreakingNewsBanner />
      <CategoryNavBar />
      <div className="flex-1 flex min-w-0">
        <Sidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>
          <Footer />
        </div>
      </div>
      <LoginPromptModal />
      <ToastContainer />
    </div>
  );
}
