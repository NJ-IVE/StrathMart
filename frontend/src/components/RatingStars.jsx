import { Stars } from './ui';

export default function RatingStars({ score, size = 'sm', showNumber = false }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Stars score={score} size={size === 'lg' ? 22 : 15} />
      {showNumber && (
        <span className="ml-0.5 font-display text-sm font-bold text-ink">{Number(score || 0).toFixed(1)}</span>
      )}
    </span>
  );
}
