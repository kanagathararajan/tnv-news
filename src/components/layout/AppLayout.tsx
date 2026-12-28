import React from 'react';
import { Header } from './Header';
import { BreakingNewsBanner } from './BreakingNewsBanner';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { LoginPromptModal, ToastContainer } from '../common/States';
import { TamilNaduSilhouettes } from '../auth/TamilNaduSilhouettes';
import { AssistantProvider } from '../../context/AssistantContext';
import { TnvNewsAssistant } from '../assistant/TnvNewsAssistant';

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AssistantProvider>
      <div className="relative min-h-screen flex flex-col paper-surface text-[#141A15] dark:text-[#EEF2EC]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-[4px] focus:bg-[#F5C400] focus:text-[#003D26] focus:text-sm focus:font-semibold focus:shadow-md focus:outline-2 focus:outline-[#064B2F]"
        >
          Skip to main content
        </a>

        {/* Faint text-free Tamil Nadu architectural silhouettes tucked strictly into bottom corners */}
        <TamilNaduSilhouettes offsetForSidebar />

        <Header />

        <div className="relative flex-1 flex min-w-0">
          <Sidebar />
          <div className="relative z-10 flex-1 min-w-0 flex flex-col">
            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-7 py-5 focus:outline-none"
            >
              <BreakingNewsBanner />
              {children}
            </main>
            <Footer />
          </div>
        </div>

        <TnvNewsAssistant />
        <LoginPromptModal />
        <ToastContainer />
      </div>
    </AssistantProvider>
  );
}
