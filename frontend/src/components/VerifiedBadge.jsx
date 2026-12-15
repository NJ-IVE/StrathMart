import { Icon } from './ui';

export default function VerifiedBadge({ size = 'sm' }) {
  const cls = size === 'lg'
    ? 'text-xs font-bold px-3 py-1 rounded-full bg-mint text-success inline-flex items-center gap-1'
    : 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-mint text-success inline-flex items-center gap-1';
  return (
    <span className={cls}>
      <Icon name="check" size={13} strokeWidth={2.8} /> Verified seller
    </span>
  );
}
