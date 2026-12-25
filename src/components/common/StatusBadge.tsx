import type React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FilePenLine,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ArticleStatus, ReportReason, ReportStatus, UserRole } from '../../types';
import { ARTICLE_STATUS_LABELS, ROLE_LABELS } from '../../styles/theme';
import { REPORT_STATUS_LABELS } from '../../utils/reportLogic';

export function StatusBadge({ status }: { status: ArticleStatus }) {
  const styles: Record<ArticleStatus, string> = {
    draft:
      'text-[#3D4A3F] dark:text-[#CBD5CE] bg-[#F1F3F0] dark:bg-[#222824] border-[#CDD4CE] dark:border-[#3A443D]',
    approved:
      'text-[#104D2B] dark:text-[#7CE0A0] bg-[#E3F2E8] dark:bg-[#143020] border-[#B7DEC4] dark:border-[#245939]',
    pending:
      'text-[#714D00] dark:text-[#FACC15] bg-[#FEF6D8] dark:bg-[#362B0B] border-[#F4DF8A] dark:border-[#6A5212]',
    rejected:
      'text-[#8A1C1C] dark:text-[#FCA5A5] bg-[#FDECEC] dark:bg-[#3B1818] border-[#F3BABA] dark:border-[#6F2A2A]',
    removed:
      'text-[#7F1D1D] dark:text-[#FCA5A5] bg-[#FEE2E2] dark:bg-[#3F1515] border-[#F5B7B7] dark:border-[#7A2A2A]',
  };

  const icons: Record<ArticleStatus, React.ReactNode> = {
    draft: <FilePenLine className="h-3 w-3 shrink-0" aria-hidden="true" />,
    approved: <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />,
    pending: <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />,
    rejected: <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />,
    removed: <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold tracking-wide rounded-[3px] border whitespace-nowrap ${styles[status]}`}
    >
      {icons[status]}
      {ARTICLE_STATUS_LABELS[status]}
    </span>
  );
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const styles: Record<ReportStatus, string> = {
    new:
      'text-[#991B1B] dark:text-[#FCA5A5] bg-[#FEE2E2] dark:bg-[#3B1616] border-[#F5B7B7] dark:border-[#7A2A2A]',
    under_review:
      'text-[#714D00] dark:text-[#F5C400] bg-[#FEF6D8] dark:bg-[#362B0B] border-[#EED26D] dark:border-[#6A5212]',
    escalated:
      'text-[#9A3412] dark:text-[#FDBA74] bg-[#FFEDD5] dark:bg-[#3A2210] border-[#FDBA74] dark:border-[#7C3A14]',
    resolved:
      'text-[#064B2F] dark:text-[#7CE0A0] bg-[#E3F2E8] dark:bg-[#143020] border-[#B7DEC4] dark:border-[#245939]',
  };

  const icons: Record<ReportStatus, React.ReactNode> = {
    new: <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />,
    under_review: <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />,
    escalated: <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />,
    resolved: <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold tracking-wide rounded-[3px] border whitespace-nowrap ${styles[status]}`}
    >
      {icons[status]}
      {REPORT_STATUS_LABELS[status]}
    </span>
  );
}

export function ReportReasonBadge({ reason }: { reason: ReportReason }) {
  const styles: Record<ReportReason, string> = {
    'False or inaccurate information':
      'text-[#991B1B] dark:text-[#FCA5A5] bg-[#FEE2E2] dark:bg-[#3B1616] border-[#F5B7B7] dark:border-[#7A2A2A]',
    'Misleading headline or content':
      'text-[#9A3412] dark:text-[#FDBA74] bg-[#FFEDD5] dark:bg-[#3A2210] border-[#FCD3B0] dark:border-[#7C3A14]',
    'Incorrect facts or statistics':
      'text-[#714D00] dark:text-[#F5C400] bg-[#FEF6D8] dark:bg-[#362B0B] border-[#EED26D] dark:border-[#6A5212]',
    'Inappropriate content':
      'text-[#831843] dark:text-[#F9A8D4] bg-[#FCE7F3] dark:bg-[#3A1527] border-[#F5B8D8] dark:border-[#7A254F]',
    'Duplicate news':
      'text-[#1E40AF] dark:text-[#93C5FD] bg-[#DBEAFE] dark:bg-[#172540] border-[#BFDBFE] dark:border-[#2A4A7C]',
    'Copyright concerns':
      'text-[#5B21B6] dark:text-[#C4B5FD] bg-[#EDE9FE] dark:bg-[#271845] border-[#DDD6FE] dark:border-[#4D328A]',
    Other:
      'text-[#3D4A3F] dark:text-[#CBD5CE] bg-[#F1F3F0] dark:bg-[#222824] border-[#CDD4CE] dark:border-[#3A443D]',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-[3px] border leading-snug ${styles[reason]}`}
    >
      {reason}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const styles: Record<UserRole, string> = {
    super_admin:
      'text-[#003D26] bg-[#F5C400] border-[#E0B300]',
    district_admin:
      'text-white bg-[#064B2F] border-[#003D26]',
    volunteer_author:
      'text-[#064B2F] dark:text-[#86EFAC] bg-[#E7F4EC] dark:bg-[#163624] border-[#B8DEC6] dark:border-[#285A3C]',
    reader:
      'text-[#3D4A3F] dark:text-[#D1DBD3] bg-[#EEF2EC] dark:bg-[#242B25] border-[#CFD8CE] dark:border-[#39423A]',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-[3px] border whitespace-nowrap ${styles[role]}`}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}
