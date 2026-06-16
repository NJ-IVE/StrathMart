export default function RatingStars({ score, size = 'sm', showNumber = false }) {
  const filled = Math.round(score || 0);
  const starSize = size === 'lg' ? 'text-xl' : 'text-sm';

  return (
    <span className={`inline-flex items-center gap-0.5 ${starSize}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= filled ? 'text-yellow-400' : 'text-gray-200'}>★</span>
      ))}
      {showNumber && (
        <span className="text-xs text-gray-500 ml-1">{Number(score || 0).toFixed(1)}</span>
      )}
    </span>
  );
}
