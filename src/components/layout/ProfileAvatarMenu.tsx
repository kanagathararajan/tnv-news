import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, User as UserIcon } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ROLE_LABELS } from '../../styles/theme';

export function ProfileAvatarMenu() {
  const { currentUser, logout } = useApp();
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    setImgFailed(false);
  }, [currentUser?.avatarUrl]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  if (!currentUser) {
    return (
      <Link
        to="/login"
        className="inline-flex items-center justify-center px-2.5 sm:px-4 h-8 sm:h-10 text-xs sm:text-[13.5px] font-semibold rounded-[4px] bg-[#F5C400] hover:bg-[#E0B300] active:bg-[#D1A600] text-[#003D26] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Login
      </Link>
    );
  }

  const showPhoto = Boolean(currentUser.avatarUrl) && !imgFailed;

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate('/');
  };

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Open profile menu for ${currentUser.name}`}
        aria-expanded={open}
        aria-haspopup="menu"
        className="h-9 w-9 sm:h-10 sm:w-10 rounded-full overflow-hidden border-2 border-[#F5C400]/80 hover:border-[#F5C400] bg-[#003D26] text-[#F5C400] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C400]"
      >
        {showPhoto ? (
          <img
            src={currentUser.avatarUrl}
            alt={currentUser.name}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-xs sm:text-[13px] font-bold tracking-tight leading-none select-none">
            {currentUser.avatarInitials}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account options"
          className="absolute right-0 mt-2.5 w-[272px] max-w-[calc(100vw-1.5rem)] rounded-[6px] bg-white dark:bg-[#171D19] border border-[#DDD7CA] dark:border-[#2B352E] shadow-[0_8px_24px_rgba(0,0,0,0.12)] py-2 z-50 text-[#1A241E] dark:text-[#EEF2EC]"
        >
          {/* User identity header */}
          <div className="px-4 py-3 flex items-center gap-3 border-b border-[#E7E2D7] dark:border-[#29322C]">
            <span className="h-11 w-11 rounded-full overflow-hidden border border-[#064B2F]/25 dark:border-[#F5C400]/50 bg-[#064B2F] dark:bg-[#003D26] text-[#F5C400] inline-flex items-center justify-center shrink-0">
              {showPhoto ? (
                <img
                  src={currentUser.avatarUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-sm font-bold tracking-tight leading-none">
                  {currentUser.avatarInitials}
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#064B2F] dark:text-white truncate">
                {currentUser.name}
              </p>
              <p className="text-xs text-[#626B64] dark:text-[#9CA89E] truncate">
                {currentUser.email}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#064B2F] dark:text-[#F5C400]">
                {ROLE_LABELS[currentUser.role]}
              </p>
            </div>
          </div>

          {/* Menu actions */}
          <div className="py-1">
            <Link
              to="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] font-medium text-[#1A241E] dark:text-[#E5ECE6] hover:bg-[#F5F2EA] dark:hover:bg-[#212A24] focus-visible:bg-[#F5F2EA] dark:focus-visible:bg-[#212A24] focus-visible:outline-none transition-colors"
            >
              <UserIcon className="h-4 w-4 text-[#626B64] dark:text-[#9CA89E]" strokeWidth={1.75} aria-hidden="true" />
              View My Profile
            </Link>
          </div>

          <div className="pt-1 border-t border-[#E7E2D7] dark:border-[#29322C]">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] font-medium text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#311A1A] focus-visible:bg-[#FEF2F2] dark:focus-visible:bg-[#311A1A] focus-visible:outline-none transition-colors cursor-pointer text-left"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
