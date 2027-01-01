import type { Operator } from '../types';

interface BrandBadgeProps {
  operator: Operator | undefined;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandBadge({ operator, size = 'md' }: BrandBadgeProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-[11px]'
      : size === 'lg'
        ? 'h-12 w-12 text-sm'
        : 'h-10 w-10 text-xs';

  const bgColor = operator?.color || '#1E1B4B';
  const monogram = operator?.monogram || 'PM';

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-tight text-white shadow-sm select-none`}
      style={{ backgroundColor: bgColor }}
      aria-hidden="true"
    >
      {monogram}
    </span>
  );
}
