import tnSkyline from '../../assets/images/tn_newspaper_silhouettes_1798014483299.jpg';

/**
 * Transparent newspaper-print engraving skyline featuring iconic Tamil Nadu
 * landmarks (Madurai Meenakshi gopuram, Thanjavur Brihadeeswarar Temple,
 * Mahabalipuram Shore Temple, Kanyakumari Thiruvalluvar Statue, Pamban Bridge,
 * Indo-Saracenic dome, Marina lighthouse, coconut palms, and Nilgiris hills).
 *
 * Uses CSS blend modes (multiply on light paper, inverted screen on dark
 * charcoal) so the white ground disappears 100% transparently onto the canvas.
 */
export function TamilNaduSilhouettes({
  offsetForSidebar = false,
}: {
  offsetForSidebar?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className={`absolute bottom-0 right-0 left-0 ${
          offsetForSidebar ? 'lg:left-[236px]' : ''
        } flex items-end justify-center`}
      >
        <img
          src={tnSkyline}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full max-w-[1600px] h-auto object-contain object-bottom opacity-[0.16] mix-blend-multiply dark:opacity-[0.10] dark:invert dark:mix-blend-screen"
        />
      </div>
    </div>
  );
}
