import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useApp } from '../../context/AppContext';

export function Footer() {
  const { resetDemoState } = useApp();

  return (
    <footer className="bg-[#104D2B] dark:bg-[#0C1D13] text-white border-t border-[#1E6A3E] dark:border-[#1E3B28] mt-16">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          <div className="space-y-4">
            <BrandLogo size="md" showMotto onDark />
            <p className="text-sm text-white/80 leading-relaxed max-w-sm">
              Community journalism and district-wise civic reporting across all 35
              operational districts of Tamil Nadu.
            </p>
            <p className="text-xs text-[#FACC15] font-medium">
              இயன்றதை இணைந்து செய்வோம்!
            </p>
          </div>

          <div className="md:justify-self-center">
            <h3 className="text-sm font-semibold text-[#FACC15] mb-3 tracking-wide">
              Editions
            </h3>
            <ul className="space-y-2 text-sm text-white/85">
              <li><Link to="/" className="hover:text-[#FACC15]">Home Front Page</Link></li>
              <li><Link to="/trending" className="hover:text-[#FACC15]">Trending News</Link></li>
              <li><Link to="/district/chennai" className="hover:text-[#FACC15]">District News</Link></li>
              <li><Link to="/general" className="hover:text-[#FACC15]">General Tamil Nadu News</Link></li>
              <li><Link to="/breaking" className="hover:text-[#FACC15]">Breaking News</Link></li>
              <li><Link to="/author/submit" className="hover:text-[#FACC15]">Submit a Report</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#FACC15] mb-3 tracking-wide">
              Prototype Notice
            </h3>
            <p className="text-xs text-white/75 leading-relaxed">
              This is a frontend-only interactive demonstration using fictional sample
              articles and simulated authentication stored locally in your browser.
              No backend server, database, or email service is connected.
            </p>
            <button
              type="button"
              onClick={resetDemoState}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-white/25 text-white/90 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset demo data
            </button>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-white/70">
          <span>© 2026 Tamil Nadu Volunteers (TNV News). Frontend Demonstration Build.</span>
          <span>35 Operational Districts · Statewide General Edition</span>
        </div>
      </div>
    </footer>
  );
}
