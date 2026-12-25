import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'approve' | 'reject' | 'neutral';
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export function ConfirmationModal({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'neutral',
  onConfirm,
  onCancel,
  children,
}: ConfirmationModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const confirmStyle =
    variant === 'reject'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
      : variant === 'approve'
        ? 'bg-[#063F22] hover:bg-[#042915] text-white'
        : 'bg-[#063F22] hover:bg-[#031F10] text-white dark:bg-[#FACC15] dark:text-[#111812] dark:hover:bg-[#EAB308]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#1A1E1B] border border-[#D4DCD2] dark:border-[#2F3931] rounded-md shadow-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <h3
            id="confirm-modal-title"
            className="font-serif text-xl font-bold text-[#141A15] dark:text-white"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1 text-[#5A675C] hover:text-[#141A15] dark:text-[#9CA89E] dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p
          id="confirm-modal-desc"
          className="mt-2.5 text-sm text-[#4A574C] dark:text-[#C5CFC7] leading-relaxed"
        >
          {description}
        </p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-sm border border-[#CFD8CE] dark:border-[#39423A] text-[#2C3A2F] dark:text-[#DCE4DD] hover:bg-[#F2F5F0] dark:hover:bg-[#252D26] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-semibold rounded-sm transition-colors cursor-pointer ${confirmStyle}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
