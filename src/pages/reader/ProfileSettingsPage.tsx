import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellOff, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RoleBadge } from '../../components/common/StatusBadge';
import { DISTRICTS, OPERATIONAL_DISTRICTS, getDistrictById, getDistrictName } from '../../mock/districts';
import { EmptyState } from '../../components/common/States';

export function ProfileSettingsPage() {
  const {
    currentUser,
    updateProfile,
    userSubscriptions,
    toggleSubscription,
    updateSubscriptionPreference,
  } = useApp();
  const [name, setName] = useState(currentUser?.name ?? '');
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [preferred, setPreferred] = useState<string[]>(
    currentUser?.preferredDistrictIds ?? [],
  );
  const [managePickerOpen, setManagePickerOpen] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setBio(currentUser.bio ?? '');
      setPreferred(currentUser.preferredDistrictIds);
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <EmptyState
        title="Sign in to view your Profile"
        description="Manage your display name, biography, preferred districts, and district notification settings."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] text-white">
            Login
          </Link>
        }
      />
    );
  }

  const togglePref = (id: string) => {
    setPreferred((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, bio, preferredDistrictIds: preferred });
  };

  const followedIds = new Set(userSubscriptions.map((s) => s.districtId));

  return (
    <div className="max-w-2xl space-y-8">
      <div className="border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-3">
        <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white">
          Profile Settings
        </h1>
        <p className="text-sm text-[#556357] dark:text-[#A4B0A6] mt-1">
          Changes persist locally in this frontend demonstration.
        </p>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E4EAE2] dark:border-[#2B332C]">
          <div className="flex items-center gap-3">
            <div
              className="h-14 w-14 rounded-sm flex items-center justify-center text-lg font-bold text-white border border-[#FACC15]/50"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.avatarInitials}
            </div>
            <div>
              <p className="font-bold text-[#141A15] dark:text-white">{currentUser.name}</p>
              <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">{currentUser.email}</p>
            </div>
          </div>
          <RoleBadge role={currentUser.role} />
        </div>

        {(currentUser.role === 'district_admin' || currentUser.role === 'volunteer_author') && (
          <div className="p-3.5 rounded-sm bg-[#F2F6F0] dark:bg-[#222923] text-xs space-y-2">
            <span className="font-semibold text-[#5B6B5E] dark:text-[#9CA89E] block">
              Assigned Districts ({currentUser.assignedDistrictIds.length}):
            </span>
            {currentUser.assignedDistrictIds.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {currentUser.assignedDistrictIds.map((id) => (
                  <span
                    key={id}
                    className="px-2.5 py-1 rounded-[3px] bg-white dark:bg-[#171D19] border border-[#CFD8CE] dark:border-[#344036] font-semibold text-[#064B2F] dark:text-[#F5C400]"
                  >
                    {getDistrictName(id)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[#5B6B5E] dark:text-[#9CA89E]">No districts assigned yet.</p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="profile-name" className="block text-xs font-semibold">Full Name</label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-bio" className="block text-xs font-semibold">Short Bio</label>
          <textarea
            id="profile-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold">Preferred Districts</p>
          <div className="max-h-40 overflow-y-auto p-3 rounded-sm border border-[#CFD8CE] dark:border-[#344036] bg-[#F7F9F5] dark:bg-[#141815] grid grid-cols-2 sm:grid-cols-3 gap-2">
            {OPERATIONAL_DISTRICTS.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferred.includes(d.id)}
                  onChange={() => togglePref(d.id)}
                  className="accent-[#176B3A]"
                />
                <span className="truncate">{d.name}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 text-sm font-semibold rounded-sm bg-[#063F22] hover:bg-[#042915] text-white cursor-pointer"
        >
          Save Profile
        </button>
      </form>

      {/* Compact District Notifications section */}
      <section
        id="district-notifications"
        aria-labelledby="district-notifications-heading"
        className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4EAE2] dark:border-[#2B332C]">
          <div>
            <h2
              id="district-notifications-heading"
              className="font-serif text-xl font-bold text-[#104D2B] dark:text-white"
            >
              District Notifications
            </h2>
            <p className="text-xs text-[#556357] dark:text-[#9FAEA1] mt-0.5">
              Choose districts you want alerts for when new reports are published.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setManagePickerOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border border-[#C6D1C4] dark:border-[#39423A] text-[#104D2B] dark:text-[#FACC15] hover:bg-[#F2F6F0] dark:hover:bg-[#222923] cursor-pointer whitespace-nowrap"
          >
            Manage preferences
            {managePickerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {userSubscriptions.length === 0 ? (
          <p className="text-sm text-[#5B6B5E] dark:text-[#9CA89E] py-2">
            You have not followed any districts yet. Toggle the notification bell on any district page or click “Manage preferences” above.
          </p>
        ) : (
          <div className="divide-y divide-[#E7ECE5] dark:divide-[#29312B]">
            {userSubscriptions.map((sub) => {
              const dist = getDistrictById(sub.districtId);
              if (!dist) return null;
              return (
                <div
                  key={sub.districtId}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <Link
                      to={dist.isGeneral ? '/general' : `/district/${dist.slug}`}
                      className="text-sm font-semibold text-[#141A15] dark:text-white hover:text-[#176B3A] dark:hover:text-[#FACC15]"
                    >
                      {dist.name}
                    </Link>
                    <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                      {sub.instantAlerts ? 'Instant alerts enabled' : 'Instant alerts paused'}
                      {sub.dailyDigest ? ' · Daily digest on' : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#4A574C] dark:text-[#BFC9C1] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sub.instantAlerts}
                        onChange={(e) =>
                          updateSubscriptionPreference(dist.id, {
                            instantAlerts: e.target.checked,
                          })
                        }
                        className="accent-[#176B3A]"
                      />
                      Instant
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleSubscription(dist.id)}
                      aria-label={`Disable notifications for ${dist.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-sm border border-[#CFD8CE] dark:border-[#39423A] text-[#556357] dark:text-[#C5CFC7] hover:border-[#B91C1C] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <BellOff className="h-3 w-3" />
                      Stop
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {managePickerOpen && (
          <div className="pt-3 border-t border-[#E4EAE2] dark:border-[#2B332C] space-y-2.5">
            <p className="text-xs font-semibold text-[#3C4B3E] dark:text-[#C5CFC7]">
              Toggle notifications for Tamil Nadu districts (scroll for all 35 + General):
            </p>
            <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 rounded-sm border border-[#E4EAE2] dark:border-[#2B332C] bg-[#FAFCF9] dark:bg-[#141815]">
              {DISTRICTS.map((dist) => {
                const enabled = followedIds.has(dist.id);
                return (
                  <button
                    key={dist.id}
                    type="button"
                    onClick={() => toggleSubscription(dist.id)}
                    aria-pressed={enabled}
                    className={`flex items-center justify-between gap-2 px-3 py-1.5 text-xs rounded-sm border transition-colors cursor-pointer ${
                      enabled
                        ? 'bg-[#E5F2E9] dark:bg-[#193524] border-[#B2DAC0] dark:border-[#2C5B3D] text-[#104D2B] dark:text-[#FACC15] font-semibold'
                        : 'bg-[#F7F9F5] dark:bg-[#141815] border-[#DCE2D9] dark:border-[#2B332C] text-[#3C4B3E] dark:text-[#C5CFC7]'
                    }`}
                  >
                    <span className="truncate">{dist.name}</span>
                    <Bell className={`h-3.5 w-3.5 shrink-0 ${enabled ? 'fill-current' : ''}`} />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
