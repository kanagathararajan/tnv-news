import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { OPERATIONAL_DISTRICTS } from '../../mock/districts';

export function RegisterPage() {
  const { register } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [preferredDistrictIds, setPreferredDistrictIds] = useState<string[]>(['chennai']);
  const [error, setError] = useState('');

  const toggleDistrict = (id: string) => {
    setPreferredDistrictIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !password) {
      setError('Please complete all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const res = await register({
      name,
      email,
      password,
      preferredDistrictIds,
    });
    if (!res.success) {
      setError(res.error ?? 'Could not create account.');
      return;
    }
    navigate('/');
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
        <div className="w-full max-w-[620px] bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 sm:p-8">
          <BrandLogo size="md" showMotto />
          <h1 className="mt-5 font-serif text-3xl font-bold text-[#104D2B] dark:text-white">
            Register Reader Account
          </h1>
          <p className="mt-1.5 text-sm text-[#556357] dark:text-[#A9B5AB]">
            Create a simulated local account to like, comment, save stories, and follow preferred districts.
          </p>

          <div className="mt-4 p-3 rounded-sm bg-[#FEF6D8] dark:bg-[#31260A] border border-[#F4DF8A] dark:border-[#6A5212] flex items-start gap-2.5 text-xs text-[#6B4A00] dark:text-[#FACC15]">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Demonstration registration stored locally in browser state only.</span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div role="alert" className="p-3 rounded-sm bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-name" className="block text-xs font-semibold">Full Name</label>
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-xs font-semibold">Email Address</label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-pass" className="block text-xs font-semibold">Password</label>
                <input
                  id="reg-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="reg-confirm" className="block text-xs font-semibold">Confirm Password</label>
                <input
                  id="reg-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold">Preferred Districts ({preferredDistrictIds.length} selected)</p>
              <div className="max-h-40 overflow-y-auto p-3 rounded-sm border border-[#CFD8CE] dark:border-[#344036] bg-[#F7F9F5] dark:bg-[#141815] grid grid-cols-2 sm:grid-cols-3 gap-2">
                {OPERATIONAL_DISTRICTS.map((d) => {
                  const active = preferredDistrictIds.includes(d.id);
                  return (
                    <label
                      key={d.id}
                      className={`flex items-center gap-2 text-xs px-2 py-1.5 rounded-sm cursor-pointer ${
                        active
                          ? 'bg-[#E3F2E8] dark:bg-[#193524] text-[#104D2B] dark:text-[#FACC15] font-semibold'
                          : 'text-[#39473B] dark:text-[#BFC9C1] hover:bg-[#EAF0E7] dark:hover:bg-[#1F2721]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleDistrict(d.id)}
                        className="accent-[#176B3A]"
                      />
                      <span className="truncate">{d.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Register
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-[#E4EAE2] dark:border-[#2B332C] text-xs text-center text-[#556357] dark:text-[#A4B0A6]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
