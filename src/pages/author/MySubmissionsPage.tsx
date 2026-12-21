import { Link } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import { formatShortDate } from '../../utils/newsLogic';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AdminStatCard, AdminTable } from '../../components/admin/AdminWidgets';
import { EmptyState } from '../../components/common/States';

export function MySubmissionsPage() {
  const { currentUser, articles } = useApp();

  if (!currentUser) {
    return (
      <EmptyState
        title="Sign in to view your submissions"
        description="Track Pending Review, Approved, and Rejected article statuses here."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] text-white">
            Login
          </Link>
        }
      />
    );
  }

  const mine = articles.filter((a) => a.authorId === currentUser.id);
  const pendingCount = mine.filter((a) => a.status === 'pending').length;
  const approvedCount = mine.filter((a) => a.status === 'approved').length;
  const rejectedCount = mine.filter((a) => a.status === 'rejected').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-3">
        <div>
          <p className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
            Volunteer Author Desk
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white mt-0.5">
            My Submissions
          </h1>
        </div>
        <Link
          to="/author/submit"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white"
        >
          <FilePlus2 className="h-4 w-4" />
          Submit Article
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard label="Total Submitted" value={mine.length} />
        <AdminStatCard label="Pending Review" value={pendingCount} emphasis="yellow" />
        <AdminStatCard label="Approved" value={approvedCount} emphasis="green" />
        <AdminStatCard label="Rejected" value={rejectedCount} />
      </div>

      {mine.length === 0 ? (
        <EmptyState
          title="No articles submitted yet"
          description="Submit your first local Tamil Nadu report to see how it enters the district review queue."
        />
      ) : (
        <AdminTable headers={['Headline', 'District', 'Submitted', 'Status', 'Notes']}>
          {mine.map((art) => (
            <tr key={art.id} className="hover:bg-[#F7F9F5] dark:hover:bg-[#202621]">
              <td className="px-4 py-3 font-medium text-[#141A15] dark:text-white max-w-sm">
                <Link to={`/article/${art.id}`} className="hover:text-[#176B3A] dark:hover:text-[#FACC15]">
                  {art.title}
                </Link>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-[#4A574C] dark:text-[#BFC9C1]">
                {getDistrictName(art.districtId)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[#5B6B5E] dark:text-[#9CA89E] tabular-nums">
                {formatShortDate(art.submittedAt)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <StatusBadge status={art.status} />
              </td>
              <td className="px-4 py-3 text-xs text-[#5B6B5E] dark:text-[#A4B0A6] max-w-xs">
                {art.rejectionReason ?? (art.status === 'approved' ? 'Published' : 'Awaiting primary admin review')}
              </td>
            </tr>
          ))}
        </AdminTable>
      )}
    </div>
  );
}
