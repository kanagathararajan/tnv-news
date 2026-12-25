import React, { useEffect } from 'react';
import { AlertCircle, Inbox, CheckCircle2, Info, AlertTriangle, X, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-28 rounded-sm bg-[#E6ECE3] dark:bg-[#222923]"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-[#C7D2C5] dark:border-[#343F36] rounded-sm bg-white/70 dark:bg-[#1A1E1B]/70">
      <Inbox className="h-9 w-9 text-[#176B3A]/70 dark:text-[#FACC15]/80 mb-3" />
      <h3 className="font-serif text-lg font-semibold text-[#141A15] dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[#556357] dark:text-[#A9B5AB]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load content',
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center text-center py-12 px-6 border border-[#F2C3C3] dark:border-[#6A2828] rounded-sm bg-[#FEF2F2] dark:bg-[#2A1616]"
      role="alert"
    >
      <AlertCircle className="h-9 w-9 text-[#B91C1C] dark:text-[#FCA5A5] mb-3" />
      <h3 className="font-serif text-lg font-semibold text-[#7F1D1D] dark:text-[#FEE2E2]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[#991B1B] dark:text-[#FCA5A5]">
        {description}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-4 py-2 text-sm font-medium bg-[#B91C1C] text-white rounded-sm hover:bg-[#991B1B] cursor-pointer"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function LoginPromptModal() {
  const { loginPromptAction, closeLoginPrompt } = useApp();

  useEffect(() => {
    if (!loginPromptAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLoginPrompt();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loginPromptAction, closeLoginPrompt]);

  if (!loginPromptAction) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
      aria-describedby="login-prompt-desc"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#1A1E1B] border border-[#D4DCD2] dark:border-[#2F3931] rounded-md shadow-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-sm bg-[#E7F4EC] dark:bg-[#183825] text-[#176B3A] dark:text-[#FACC15] flex items-center justify-center">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3
              id="login-prompt-title"
              className="font-serif text-xl font-bold text-[#141A15] dark:text-white"
            >
              Sign in required
            </h3>
          </div>
          <button
            type="button"
            onClick={closeLoginPrompt}
            aria-label="Close prompt"
            className="p-1 text-[#5A675C] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <p
          id="login-prompt-desc"
          className="mt-3 text-sm text-[#4A574C] dark:text-[#C5CFC7] leading-relaxed"
        >
          Please sign in with a demonstration account to{' '}
          <strong className="font-semibold text-[#104D2B] dark:text-[#FACC15]">
            {loginPromptAction}
          </strong>
          . Visitors can freely browse all public and district reports.
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={closeLoginPrompt}
            className="px-4 py-2 text-sm font-medium rounded-sm border border-[#CFD8CE] dark:border-[#39423A] text-[#2C3A2F] dark:text-[#DCE4DD] hover:bg-[#F2F5F0] dark:hover:bg-[#252D26] cursor-pointer"
          >
            Continue reading
          </button>
          <Link
            to="/login"
            onClick={closeLoginPrompt}
            className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] hover:bg-[#042915] text-white transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#176B3A] dark:text-[#4ADE80] shrink-0 mt-0.5" />
          ) : toast.variant === 'warning' ? (
            <AlertTriangle className="h-4 w-4 text-[#B45309] dark:text-[#FACC15] shrink-0 mt-0.5" />
          ) : toast.variant === 'error' ? (
            <AlertCircle className="h-4 w-4 text-[#B91C1C] dark:text-[#FCA5A5] shrink-0 mt-0.5" />
          ) : (
            <Info className="h-4 w-4 text-[#176B3A] dark:text-[#FACC15] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className="flex items-start gap-3 p-3.5 rounded-sm bg-white dark:bg-[#1E241F] border border-[#CFD8CE] dark:border-[#344036] shadow-lg text-sm"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[#141A15] dark:text-white leading-snug">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-xs text-[#556357] dark:text-[#AEB9B0] mt-0.5">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 text-[#6E7C70] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
