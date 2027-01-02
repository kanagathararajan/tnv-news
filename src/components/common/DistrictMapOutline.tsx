import { DISTRICT_MAP_OUTLINES, DistrictMapOutlineAsset } from '../../data/districtMapOutlines';

export interface DistrictMapOutlineProps {
  /** Existing district ID (e.g. 'chennai', 'mayiladuthurai') or 'general-tn' for full Tamil Nadu state outline. */
  districtId: string;
  /** Maximum height/width box in pixels while preserving the genuine geographical aspect ratio. */
  size?: number;
  /** Stroke thickness rendered in CSS pixels via vector-effect="non-scaling-stroke". */
  strokeWidth?: number;
  /** Additional Tailwind color/alignment classes (defaults to TNV green stroke). */
  className?: string;
  /** Optional accessible label when used standalone; omit when district name is already visible. */
  label?: string;
}

/**
 * Resolves the pre-generated geographical SVG boundary for a district ID or Tamil Nadu state.
 * Returns undefined when unavailable so no inaccurate fallback shape is ever rendered.
 */
export function getDistrictMapOutlineAsset(
  districtId: string,
): DistrictMapOutlineAsset | undefined {
  const normalized = (districtId ?? '').trim().toLowerCase();
  if (!normalized) return undefined;
  if (normalized === 'general-tamil-nadu' || normalized === 'tamil-nadu') {
    return DISTRICT_MAP_OUTLINES['general-tn'];
  }
  return DISTRICT_MAP_OUTLINES[normalized];
}

/**
 * Renders an accurate, transparent-background geographical SVG boundary outline
 * for Tamil Nadu or any of the 35 operational districts.
 */
export function DistrictMapOutline({
  districtId,
  size = 18,
  strokeWidth = 1.3,
  className = 'text-[#064B2F] dark:text-[#7CE0A0]',
  label,
}: DistrictMapOutlineProps) {
  const asset = getDistrictMapOutlineAsset(districtId);
  if (!asset || asset.paths.length === 0) return null;

  const isDecorative = !label;

  return (
    <svg
      viewBox={asset.viewBox}
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 select-none align-middle ${className}`}
      aria-hidden={isDecorative ? true : undefined}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : label}
    >
      {asset.paths.map((d, index) => (
        <path key={index} d={d} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
