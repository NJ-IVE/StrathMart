export default function VerifiedBadge({ size = 'sm' }) {
  const cls = size === 'lg'
    ? 'text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1'
    : 'text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1';
  return (
    <span className={cls}>
      <span>✓</span> Verified Seller
    </span>
  );
}
