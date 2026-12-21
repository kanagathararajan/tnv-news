import { Bell } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';

interface DistrictBellButtonProps {
  districtId: string;
}

export function DistrictBellButton({ districtId }: DistrictBellButtonProps) {
  const { currentUser, userSubscriptions, toggleSubscription } = useApp();

  const isEnabled = Boolean(
    currentUser && userSubscriptions.some((s) => s.districtId === districtId),
  );
  const label = isEnabled
    ? `Disable district notifications for ${getDistrictName(districtId)}`
    : `Enable district notifications for ${getDistrictName(districtId)}`;
  const shortTooltip = isEnabled
    ? 'Disable district notifications'
    : 'Enable district notifications';

  return (
    <button
      type="button"
      onClick={() => toggleSubscription(districtId)}
      aria-label={label}
      aria-pressed={isEnabled}
      title={shortTooltip}
      className={`inline-flex items-center justify-center h-10 w-10 rounded-full border transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B3A] dark:focus-visible:outline-[#FACC15] ${
        isEnabled
          ? 'bg-[#176B3A] border-[#176B3A] text-[#FACC15] hover:bg-[#104D2B] dark:bg-[#FACC15] dark:border-[#FACC15] dark:text-[#111812] dark:hover:bg-[#EAB308]'
          : 'bg-white dark:bg-[#1E241F] border-[#C6D1C4] dark:border-[#3A453C] text-[#2C3A2F] dark:text-[#DCE4DD] hover:border-[#176B3A] hover:text-[#176B3A] dark:hover:border-[#FACC15] dark:hover:text-[#FACC15]'
      }`}
    >
      <Bell className={`h-[18px] w-[18px] ${isEnabled ? 'fill-current' : ''}`} />
    </button>
  );
}
