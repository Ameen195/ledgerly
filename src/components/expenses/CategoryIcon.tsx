import type { CategoryIconKey } from '../../lib/categories'
import { cn } from '../../lib/cn'
import { CATEGORY_ICONS, FALLBACK_ICON } from './categoryIconMap'

interface CategoryIconProps {
  icon: CategoryIconKey
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/** Category icon on a soft tile tinted with the category colour. Decorative. */
export function CategoryIcon({ icon, color, size = 'md', className }: CategoryIconProps) {
  const Icon = CATEGORY_ICONS[icon] ?? FALLBACK_ICON
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full',
        size === 'sm' && 'size-7',
        size === 'md' && 'size-10',
        size === 'lg' && 'size-12',
        className,
      )}
      style={{ backgroundColor: `${color}22`, color }}
    >
      <Icon className={cn(size === 'sm' ? 'size-3.5' : size === 'md' ? 'size-[18px]' : 'size-5')} strokeWidth={2} />
    </span>
  )
}
