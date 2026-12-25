import {
  Building2,
  CalendarDays,
  GraduationCap,
  HeartPulse,
  Landmark,
  Layers,
  ShieldAlert,
  Sprout,
  Trophy,
  Users,
  HandHeart,
} from 'lucide-react';

interface CategoryIconProps {
  category: string;
  className?: string;
}

export function CategoryIcon({ category, className = 'h-4 w-4' }: CategoryIconProps) {
  switch (category) {
    case 'Education':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'Healthcare':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'Environment':
      return <Sprout className={className} aria-hidden="true" />;
    case 'Government Schemes':
      return <Landmark className={className} aria-hidden="true" />;
    case 'Natural Disasters':
    case 'Disaster & Relief':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'Sports':
      return <Trophy className={className} aria-hidden="true" />;
    case 'Social Welfare':
      return <HandHeart className={className} aria-hidden="true" />;
    case 'Infrastructure':
      return <Building2 className={className} aria-hidden="true" />;
    case 'Community Events':
      return <CalendarDays className={className} aria-hidden="true" />;
    case 'Volunteer Activities':
      return <Users className={className} aria-hidden="true" />;
    default:
      return <Layers className={className} aria-hidden="true" />;
  }
}
