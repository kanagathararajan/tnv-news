import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { TamilNaduSilhouettes } from '../../components/auth/TamilNaduSilhouettes';
import { BRAND_LOGO_URL, ROLE_SHORT_LABELS } from '../../styles/theme';

const REMEMBERED_EMAIL_KEY = 'tnv_remembered_email';

function BrandEmblem({ sizeClass }: { sizeClass: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      className={`${sizeClass} rounded-full overflow-hidden bg-white shrink-0 border border-[#D4CFC0] dark:border-[#2E3A32] flex items-center justify-center`}
    >
      {!imgFailed ? (
        <img
          src={BRAND_LOGO_URL}
          alt="Tamil Nadu Volunteers official emblem"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-serif font-bold text-[#064B2F] text-sm">TNV</span>
      )}
    </span>
  );
}

export function LoginPage() {
  const { login, users, pushToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY));
    } catch {
      return true;
    }
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const demoAccounts = users.filter((u) => u.isDemoAccount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setIsSubmitting(true);
    const res = await login(email, password);
    setIsSubmitting(false);

    if (!res.success || !res.user) {
      setError(res.error ?? 'Unable to sign in. Please check your credentials.');
      return;
    }

    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }

    if (fromPath && fromPath.startsWith('/')) {
      navigate(fromPath, { replace: true });
      return;
    }

    // Redirect according to the account's assigned role
    if (res.user.role === 'super_admin') {
      navigate('/superadmin');
    } else if (res.user.role === 'district_admin') {
      navigate('/admin');
    } else if (res.user.role === 'volunteer_author') {
      navigate('/author/submissions');
    } else {
      navigate('/');
    }
  };

  const prefillAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123');
    setError('');
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F8F5ED] dark:bg-[#101613] text-[#1A241E] dark:text-[#EEF2EC] font-['Inter',system-ui,sans-serif]">
      {/* Faint corner Tamil Nadu architectural silhouettes (no background text) */}
      <TamilNaduSilhouettes />

      {/* Compact dark-green header */}
      <header className="relative z-10 h-16 bg-[#064B2F] dark:bg-[#003D26] border-b border-[#003D26] dark:border-white/10">
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 pr-4 border-r border-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C400] rounded-sm"
            >
              <BrandEmblem sizeClass="h-9 w-9 border-[#F5C400]/70" />
              <span className="flex flex-col leading-none">
                <span className="font-serif font-bold text-[17px] tracking-tight text-white whitespace-nowrap">
                  TNV <span className="text-[#F5C400]">News</span>
                </span>
                <span className="text-[10.5px] font-medium tracking-wide text-white/80 mt-0.5 whitespace-nowrap">
                  Tamil Nadu Volunteers
                </span>
              </span>
            </Link>
          </div>

          <ThemeToggle onDark />
        </div>
      </header>

      {/* Main centered editorial login card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-[700px] bg-white dark:bg-[#171E1A] border border-[#E2DDD0] dark:border-[#28332C] rounded-[18px] shadow-[0_6px_30px_rgba(6,75,47,0.06)] px-6 py-9 sm:px-12 sm:py-12"
        >
          {/* Card branding */}
          <div className="flex flex-col items-center text-center">
            <BrandEmblem sizeClass="h-[72px] w-[72px] sm:h-20 sm:w-20 border-[#D8D3C4] dark:border-[#344239] shadow-[0_2px_10px_rgba(6,75,47,0.08)]" />
            <p className="mt-3.5 font-serif text-lg font-bold tracking-tight text-[#064B2F] dark:text-white leading-none">
              TNV News
            </p>
            <p className="mt-1 text-xs font-medium tracking-wide text-[#626B64] dark:text-[#9CA89E]">
              Tamil Nadu Volunteers
            </p>
            <h1
              id="login-heading"
              className="mt-6 font-serif text-[26px] sm:text-[32px] font-bold tracking-tight leading-tight text-[#064B2F] dark:text-white"
            >
              Welcome to TNV News
            </h1>
          </div>

          {/* Login form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-8 w-full max-w-[460px] mx-auto space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-[10px] bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#EFC3C3] dark:border-[#6F2A2A] text-[13px] font-medium text-[#991B1B] dark:text-[#FCA5A5]"
              >
                {error}
              </div>
            )}

            {/* Email Address */}
            <div className="space-y-2">
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-[#1F2B23] dark:text-[#E2EAE4]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#626B64] dark:text-[#8E9C92]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your email"
                  className="w-full h-[58px] pl-11 pr-4 text-[15px] rounded-[11px] bg-white dark:bg-[#111714] border border-[#CBD8CE] dark:border-[#304036] text-[#1A241E] dark:text-[#EEF2EC] placeholder:text-[#78827A] dark:placeholder:text-[#7D8B81] transition-colors focus:outline-none focus:border-[#064B2F] focus:ring-2 focus:ring-[#064B2F]/15 dark:focus:border-[#F5C400] dark:focus:ring-[#F5C400]/20"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#1F2B23] dark:text-[#E2EAE4]"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#626B64] dark:text-[#8E9C92]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full h-[58px] pl-11 pr-12 text-[15px] rounded-[11px] bg-white dark:bg-[#111714] border border-[#CBD8CE] dark:border-[#304036] text-[#1A241E] dark:text-[#EEF2EC] placeholder:text-[#78827A] dark:placeholder:text-[#7D8B81] transition-colors focus:outline-none focus:border-[#064B2F] focus:ring-2 focus:ring-[#064B2F]/15 dark:focus:border-[#F5C400] dark:focus:ring-[#F5C400]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#626B64] dark:text-[#9AA89D] hover:text-[#064B2F] dark:hover:text-[#F5C400] focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Options row: Remember Me & Forgot Password? */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[13.5px]">
              <label className="inline-flex items-center gap-2.5 text-[#3B463E] dark:text-[#C5CFC7] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#064B2F] dark:accent-[#F5C400] border-[#CBD8CE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] cursor-pointer"
                />
                <span>Remember Me</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setForgotOpen(true);
                  pushToast(
                    'Password reset unavailable',
                    'Password reset functionality is currently unavailable. Please contact the admin for assistance.',
                    'info',
                  );
                }}
                className="font-medium text-[#064B2F] dark:text-[#F5C400] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-sm cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {forgotOpen && (
              <p
                role="status"
                className="text-[13px] leading-relaxed text-[#2D3B31] dark:text-[#C7D2C9] bg-[#F4F1E8] dark:bg-[#202823] border border-[#E0DBCE] dark:border-[#2F3B33] px-3.5 py-2.5 rounded-[10px]"
              >
                Password reset functionality is currently unavailable. Please contact the admin for assistance.
              </p>
            )}

            {/* Primary golden-yellow Login button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[58px] rounded-[11px] bg-[#F5C400] hover:bg-[#E5B800] active:bg-[#D6AC00] disabled:opacity-65 disabled:cursor-not-allowed text-[#003D26] font-semibold text-[16px] inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] cursor-pointer"
            >
              <span>{isSubmitting ? 'Signing in…' : 'Login'}</span>
              {!isSubmitting && (
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            {/* Sign-up section with flanking thin dividers */}
            <div className="pt-4 flex items-center gap-3.5">
              <span className="h-px flex-1 bg-[#E2DDD0] dark:bg-[#2A352E]" aria-hidden="true" />
              <p className="text-[13.5px] text-[#626B64] dark:text-[#9CA89E] whitespace-nowrap">
                New to TNV News?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#064B2F] dark:text-[#F5C400] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] rounded-sm"
                >
                  Sign Up
                </Link>
              </p>
              <span className="h-px flex-1 bg-[#E2DDD0] dark:bg-[#2A352E]" aria-hidden="true" />
            </div>
          </form>
        </section>

        {/* Discreet collapsible demo accounts helper — closed by default to keep login pristine */}
        {demoAccounts.length > 0 && (
          <details className="group mt-6 w-full max-w-[460px] text-center">
            <summary className="list-none inline-flex items-center gap-1.5 text-xs font-medium text-[#626B64] dark:text-[#8E9C92] hover:text-[#064B2F] dark:hover:text-[#F5C400] cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[#064B2F] rounded-sm px-2 py-1">
              <span>Demonstration accounts (Password123)</span>
              <ChevronDown
                className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="mt-3 p-3 rounded-[12px] bg-white/90 dark:bg-[#171E1A]/90 border border-[#E2DDD0] dark:border-[#28332C] grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => prefillAccount(acc.email)}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D4] dark:border-[#2A352E] hover:border-[#064B2F] dark:hover:border-[#F5C400] bg-[#FAF8F2] dark:bg-[#121815] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1A241E] dark:text-white truncate">
                      {acc.demoLabel ?? acc.name}
                    </span>
                    <span className="text-[10px] font-medium text-[#064B2F] dark:text-[#F5C400] shrink-0">
                      {ROLE_SHORT_LABELS[acc.role]}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#626B64] dark:text-[#9CA89E] truncate">
                    {acc.email}
                  </p>
                </button>
              ))}
            </div>
          </details>
        )}
      </main>
    </div>
  );
}
