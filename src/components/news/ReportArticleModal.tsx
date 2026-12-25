import { useEffect, useState } from 'react';
import { CheckCircle2, Flag, ShieldCheck, X } from 'lucide-react';
import { Article, ReportReason } from '../../types';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import {
  REPORT_EXPLANATION_MAX_LEN,
  REPORT_REASONS,
} from '../../utils/reportLogic';

interface ReportArticleModalProps {
  article: Article;
  isOpen: boolean;
  onClose: () => void;
}

export function ReportArticleModal({
  article,
  isOpen,
  onClose,
}: ReportArticleModalProps) {
  const { currentUser, submitArticleReport, openLoginPrompt } = useApp();
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [explanation, setExplanation] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setExplanation('');
      setAnonymous(false);
      setError(null);
      setSubmittedRef(null);
    }
  }, [isOpen, article.id]);

  if (!isOpen) return null;

  const districtName = getDistrictName(article.districtId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onClose();
      openLoginPrompt('report an article');
      return;
    }
    if (!reason) {
      setError('Please select a reason for reporting this article.');
      return;
    }

    const result = submitArticleReport({
      articleId: article.id,
      reason,
      explanation,
      anonymous,
    });

    if (!result.success) {
      setError(result.error ?? 'Could not submit report. Please review your entries.');
      return;
    }

    setError(null);
    setSubmittedRef(result.report?.id ?? 'Submitted');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-article-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAE4D7] dark:border-[#29322C] flex items-start justify-between gap-3 bg-[#FBF9F4] dark:bg-[#141915]">
          <div className="flex items-start gap-2.5 min-w-0">
            <Flag className="h-4 w-4 text-[#B91C1C] dark:text-[#FCA5A5] shrink-0 mt-1" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="report-article-title"
                className="font-serif text-xl font-bold text-[#141A15] dark:text-white leading-tight"
              >
                Report Article
              </h2>
              <p className="mt-0.5 text-xs text-[#626B64] dark:text-[#9CA89E] truncate">
                {article.id.toUpperCase()} · {districtName} Desk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report form"
            className="p-1.5 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white hover:bg-[#EFECE3] dark:hover:bg-[#232B25] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {submittedRef ? (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3 p-4 rounded-[4px] bg-[#E3F2E8] dark:bg-[#143020] border border-[#B7DEC4] dark:border-[#245939]">
              <CheckCircle2 className="h-5 w-5 text-[#064B2F] dark:text-[#7CE0A0] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-[#064B2F] dark:text-[#7CE0A0]">
                  Report submitted for review
                </p>
                <p className="text-[#1D3526] dark:text-[#C5E4CF] leading-relaxed">
                  Your report (reference <span className="font-mono font-semibold">{submittedRef}</span>) has been routed to the{' '}
                  <strong>{districtName}</strong> District Admin team.
                </p>
              </div>
            </div>
            <p className="text-xs text-[#626B64] dark:text-[#9CA89E] leading-relaxed">
              Articles are not automatically removed when reported. An authorized admin will review the facts and determine whether a correction, update, or escalation is needed.
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3">
            <div className="px-3 py-2 rounded-[4px] bg-[#F8F5ED] dark:bg-[#1D241F] border border-[#E5DFD2] dark:border-[#2C352E]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#626B64] dark:text-[#9CA89E]">
                Article Being Reported
              </p>
              <p className="mt-0.5 text-[13px] font-medium text-[#141A15] dark:text-white line-clamp-2">
                {article.title}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-2.5 rounded-[4px] bg-[#FEE2E2] dark:bg-[#3B1616] border border-[#F5B7B7] dark:border-[#7A2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
              >
                {error}
              </div>
            )}

            <fieldset className="space-y-1.5">
              <legend className="text-xs font-semibold text-[#2A332C] dark:text-[#DCE4DD]">
                Reason for reporting <span className="text-[#B91C1C]">*</span>
              </legend>
              <div className="grid grid-cols-1 gap-1">
                {REPORT_REASONS.map((opt) => {
                  const selected = reason === opt;
                  return (
                    <label
                      key={opt}
                      className={`flex items-center gap-2.5 px-3 py-1.5 rounded-[4px] border text-[13px] cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#EEF5F0] dark:bg-[#193022] border-[#064B2F] dark:border-[#F5C400] text-[#064B2F] dark:text-[#F5C400] font-medium'
                          : 'bg-white dark:bg-[#141915] border-[#DFD9CC] dark:border-[#2E3831] text-[#263029] dark:text-[#D5DDD6] hover:bg-[#FAF7F0] dark:hover:bg-[#1F2621]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={opt}
                        checked={selected}
                        onChange={() => {
                          setReason(opt);
                          if (error) setError(null);
                        }}
                        className="accent-[#064B2F] dark:accent-[#F5C400]"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="report-explanation"
                  className="text-xs font-semibold text-[#2A332C] dark:text-[#DCE4DD]"
                >
                  Additional explanation {reason === 'Other' ? <span className="text-[#B91C1C]">*</span> : '(optional)'}
                </label>
                <span className="text-[11px] text-[#626B64] dark:text-[#9CA89E] tabular-nums">
                  {explanation.length}/{REPORT_EXPLANATION_MAX_LEN}
                </span>
              </div>
              <textarea
                id="report-explanation"
                rows={2}
                maxLength={REPORT_EXPLANATION_MAX_LEN}
                value={explanation}
                onChange={(e) => {
                  setExplanation(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Describe the specific fact, statistic, or section that needs review…"
                className="w-full p-2 text-[13px] rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036] text-[#141A15] dark:text-[#EEF2EC] focus:outline-none focus:border-[#064B2F] dark:focus:border-[#F5C400]"
              />
            </div>

            <label className="flex items-start gap-2 text-[11.5px] text-[#4F5D51] dark:text-[#B5C0B7] cursor-pointer">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="mt-0.5 accent-[#064B2F] dark:accent-[#F5C400]"
              />
              <span>
                Keep my name private in admin review summaries. Your email address is always masked for privacy.
              </span>
            </label>

            <div className="flex items-center gap-2 text-[11px] text-[#626B64] dark:text-[#9CA89E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#064B2F] dark:text-[#F5C400] shrink-0" aria-hidden="true" />
              <span>Submitted reports are reviewed by authorized admins; articles are never automatically removed.</span>
            </div>

            <div className="pt-2.5 border-t border-[#EAE4D7] dark:border-[#29322C] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#3C4B3E] dark:text-[#D5DDD6] hover:bg-[#F5F1E8] dark:hover:bg-[#232B25] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold rounded-[4px] bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B91C1C] focus-visible:outline-offset-2"
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
