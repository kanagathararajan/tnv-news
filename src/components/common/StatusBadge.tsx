import { ArticleStatus, UserRole } from '../../types';
import { ARTICLE_STATUS_LABELS, ROLE_LABELS } from '../../styles/theme';

export function StatusBadge({ status }: { status: ArticleStatus }) {
  const styles: Record<ArticleStatus, string> = {
    approved:
      'text-[#104D2B] dark:text-[#7CE0A0] bg-[#E3F2E8] dark:bg-[#143020] border-[#B7DEC4] dark:border-[#245939]',
    pending:
      'text-[#714D00] dark:text-[#FACC15] bg-[#FEF6D8] dark:bg-[#362B0B] border-[#F4DF8A] dark:border-[#6A5212]',
    rejected:
      'text-[#8A1C1C] dark:text-[#FCA5A5] bg-[#FDECEC] dark:bg-[#3B1818] border-[#F3BABA] dark:border-[#6F2A2A]',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-wide rounded-sm border whitespace-nowrap ${styles[status]}`}
    >
      {ARTICLE_STATUS_LABELS[status]}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const styles: Record<UserRole, string> = {
    super_admin:
      'text-[#111812] bg-[#FACC15] border-[#EAB308]',
    district_admin:
      'text-white bg-[#176B3A] border-[#104D2B]',
    volunteer_author:
      'text-[#104D2B] dark:text-[#86EFAC] bg-[#E7F4EC] dark:bg-[#163624] border-[#B8DEC6] dark:border-[#285A3C]',
    reader:
      'text-[#3D4A3F] dark:text-[#D1DBD3] bg-[#EEF2EC] dark:bg-[#242B25] border-[#CFD8CE] dark:border-[#39423A]',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-sm border whitespace-nowrap ${styles[role]}`}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}
