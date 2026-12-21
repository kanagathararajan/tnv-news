import React from 'react';

interface AdminStatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  emphasis?: 'green' | 'yellow' | 'neutral';
}

export function AdminStatCard({
  label,
  value,
  helper,
  emphasis = 'neutral',
}: AdminStatCardProps) {
  const accentText =
    emphasis === 'green'
      ? 'text-[#176B3A] dark:text-[#6EE79D]'
      : emphasis === 'yellow'
        ? 'text-[#9A6B00] dark:text-[#FACC15]'
        : 'text-[#141A15] dark:text-white';

  return (
    <div className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-4 sm:p-5">
      <p className="text-xs font-semibold text-[#556357] dark:text-[#9FAEA1] tracking-wide">
        {label}
      </p>
      <p className={`mt-2 font-serif text-2xl xl:text-[26px] font-bold tabular-nums leading-none ${accentText}`}>
        {value}
      </p>
      {helper && (
        <p className="mt-2 text-xs text-[#647366] dark:text-[#8E9B90]">
          {helper}
        </p>
      )}
    </div>
  );
}

interface AdminTableProps {
  headers: string[];
  children: React.ReactNode;
}

export function AdminTable({ headers, children }: AdminTableProps) {
  return (
    <div className="w-full overflow-x-auto border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm bg-white dark:bg-[#1A1E1B]">
      <table className="w-full text-left border-collapse min-w-[640px]">
        <thead>
          <tr className="border-b border-[#DCE2D9] dark:border-[#2B332C] bg-[#F2F5F0] dark:bg-[#151916]">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] tracking-wide whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E7ECE5] dark:divide-[#262E28] text-sm">
          {children}
        </tbody>
      </table>
    </div>
  );
}
