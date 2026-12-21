import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Info, ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { RoleBadge } from '../../components/common/StatusBadge';

export function LoginPage() {
  const { login, users, pushToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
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
      setError(res.error ?? 'Unable to sign in.');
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
    <div className="min-h-screen bg-[#F7F9F5] dark:bg-[#121212] text-[#141A15] dark:text-[#EEF2EC] flex flex-col">
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#176B3A] dark:text-[#FACC15] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to TNV News
        </Link>
        <ThemeToggle />
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[960px] grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Login Form Card */}
          <div className="lg:col-span-6 bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="mb-6">
                <BrandLogo size="lg" showMotto />
              </div>

              <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white">
                Welcome back
              </h1>
              <p className="mt-1.5 text-sm text-[#556357] dark:text-[#A9B5AB]">
                Sign in with your account email. Your dashboard automatically adapts to your assigned role.
              </p>

              <div className="mt-4 p-3 rounded-sm bg-[#FEF6D8] dark:bg-[#31260A] border border-[#F4DF8A] dark:border-[#6A5212] flex items-start gap-2.5 text-xs text-[#6B4A00] dark:text-[#FACC15]">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Simulated frontend authentication only. No backend server or real credential storage is used.
                </span>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-sm bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                  >
                    {error}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#2C3A2F] dark:text-[#D1DBD3]">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@tnvnews.demo"
                    className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-[#2C3A2F] dark:text-[#D1DBD3]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full h-10 pl-3 pr-10 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5E6D61] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-[#4A574C] dark:text-[#BFC9C1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded-sm accent-[#176B3A]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      pushToast('Simulated password reset', 'Demo accounts use Password123.', 'info');
                    }}
                    className="font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                {forgotOpen && (
                  <p className="text-xs text-[#4F5D51] dark:text-[#B4C0B6] bg-[#F2F6F0] dark:bg-[#222923] p-2.5 rounded-sm">
                    Password reset emails are disabled in Phase 1. Use <strong>Password123</strong> for any demonstration account listed beside this form.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10 rounded-sm bg-[#176B3A] hover:bg-[#104D2B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isSubmitting ? 'Signing in…' : 'Login'}
                </button>
              </form>
            </div>

            <p className="mt-6 pt-4 border-t border-[#E4EAE2] dark:border-[#2B332C] text-xs text-center text-[#556357] dark:text-[#A4B0A6]">
              New to Tamil Nadu Volunteers?{' '}
              <Link to="/register" className="font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline">
                Create an account
              </Link>
            </p>
          </div>

          {/* Demonstration Accounts Directory */}
          <div className="lg:col-span-6 bg-[#104D2B] dark:bg-[#142319] text-white rounded-sm p-6 sm:p-8 border border-[#176B3A] dark:border-[#25402E] flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#FACC15] tracking-wide">
                Demonstration-Only Credentials
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-bold">
                Sample Role Accounts
              </h2>
              <p className="mt-1.5 text-sm text-white/80 leading-relaxed">
                Select any mock account below to auto-fill credentials and inspect role-based navigation and permissions. Password for all demo accounts: <span className="font-mono font-semibold text-[#FACC15]">Password123</span>.
              </p>

              <div className="mt-5 space-y-2.5">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => prefillAccount(acc.email)}
                    className="w-full text-left p-3 rounded-sm bg-white/8 hover:bg-white/15 border border-white/15 hover:border-[#FACC15]/70 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {acc.demoLabel ?? acc.name}
                      </span>
                      <RoleBadge role={acc.role} />
                    </div>
                    <p className="mt-1 text-xs font-mono text-[#FACC15]/90">
                      {acc.email}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-xs text-white/65">
              Note: Role selection is intentionally absent from the login form. Access is determined strictly by the account record.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
