import { useLocation, useNavigate } from 'react-router-dom';
import BellToggle from './BellToggle';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';

interface DistrictBellButtonProps {
  districtId: string;
}

export function DistrictBellButton({ districtId }: DistrictBellButtonProps) {
  const {
    currentUser,
    theme,
    userSubscriptions,
    notifications,
    setDistrictSubscription,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const districtName = getDistrictName(districtId);
  const isSubscribed = Boolean(
    currentUser && userSubscriptions.some((s) => s.districtId === districtId),
  );

  // Unread notifications specifically for this subscribed district and user
  const unread =
    currentUser && isSubscribed
      ? notifications.filter(
          (n) =>
            n.districtId === districtId &&
            !n.readByUserIds.includes(currentUser.id),
        ).length
      : 0;

  const handleDistrictSubscription = (targetDistrictId: string, pressed: boolean) => {
    if (!currentUser) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setDistrictSubscription(targetDistrictId, pressed);
  };

  const isDark = theme === 'dark';

  return (
    <div className="shrink-0">
      <BellToggle
        key={`${currentUser?.id ?? 'guest'}-${districtId}`}
        offLabel="Notify me"
        onLabel="You'll be notified"
        label={
          isSubscribed
            ? `Disable notifications for ${districtName}`
            : `Enable notifications for ${districtName}`
        }
        color="#f5f5f5"
        background="#063F22"
        onColor="#063F22"
        onBackground={isDark ? '#FACC15' : '#EAF2EC'}
        size="md"
        radius={22}
        ringAmplitude={17}
        ringPasses={5}
        ringDecay={1}
        ringDuration={820}
        ringPivot={16}
        crossfadeMs={200}
        revealBounce={0}
        count={unread}
        badge
        badgeColor="#ef4444"
        waves
        clapper={false}
        pressed={isSubscribed}
        defaultPressed={isSubscribed}
        onChange={(pressed: boolean) =>
          handleDistrictSubscription(districtId, pressed)
        }
      />
    </div>
  );
}
