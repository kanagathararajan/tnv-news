import { Check, Circle } from 'lucide-react';
import { getPasswordChecks } from '../../utils/newsLogic';

interface PasswordRequirementsChecklistProps {
  password: string;
  id?: string;
  className?: string;
}

export function PasswordRequirementsChecklist({
  password,
  id,
  className = '',
}: PasswordRequirementsChecklistProps) {
  const checks = getPasswordChecks(password);

  return (
    <div
      id={id}
      className={`rounded-sm border border-[#DCE2D9] dark:border-[#2B332C] bg-[#F7F9F5] dark:bg-[#141815] p-3 ${className}`}
      aria-live="polite"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#556357] dark:text-[#A4B0A6] mb-1.5">
        Password requirements
      </p>
      <ul className="space-y-1 text-xs">
        {checks.map((item) => (
          <li
            key={item.id}
            className={`flex items-center gap-2 transition-colors ${
              item.met
                ? 'text-[#176B3A] dark:text-[#7CE0A0] font-medium'
                : 'text-[#626B64] dark:text-[#9AA89D]'
            }`}
          >
            {item.met ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#176B3A] dark:text-[#7CE0A0]" aria-hidden="true" />
            ) : (
              <Circle className="h-3 w-3 shrink-0 text-[#8E9B90] dark:text-[#6E7C71]" aria-hidden="true" />
            )}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
