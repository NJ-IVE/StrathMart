import { useNavigate } from 'react-router-dom';
import VerifiedBadge from './VerifiedBadge';
import { Icon, PricePlate } from './ui';
import { CONDITION_LABELS, CONDITION_STYLES } from '../lib/labels';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ListingCard({ listing }) {
  const navigate = useNavigate();

  // Resolve first image — images is JSONB array of filenames or paths
  const images = Array.isArray(listing.images) ? listing.images : [];
  const firstImage = images.length > 0 ? images[0] : null;
  // Handle both plain filename and full path
  const imageUrl = firstImage
    ? (firstImage.startsWith('http') ? firstImage : `${API_URL}/uploads/${firstImage.replace(/^.*[\\/]/, '')}`)
    : null;

  const conditionKey = listing.condition || 'used';

  return (
    <div
      onClick={() => navigate(`/listings/${listing.listing_id}`)}
      className="group card overflow-hidden cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-float hover:border-ink/30 flex flex-col"
    >
      {/* Image */}
      <div className="relative p-2 pb-0">
        <div className="aspect-[4/3] bg-soft rounded-[16px] overflow-hidden flex-shrink-0">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={listing.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
            />
          ) : null}
          <div
            className="w-full h-full bg-soft flex items-center justify-center text-ink/30"
            style={{ display: imageUrl ? 'none' : 'flex' }}
          >
            <Icon name="box" size={44} strokeWidth={1.4} />
          </div>
        </div>
        <span
          className={`absolute left-4 top-4 rotate-[-3deg] rounded-lg px-2.5 py-0.5 font-display text-xs font-bold shadow-[0_2px_0_rgba(15,29,51,0.2)] ${
            CONDITION_STYLES[conditionKey] || CONDITION_STYLES.used
          }`}
        >
          {CONDITION_LABELS[conditionKey] || conditionKey}
        </span>
      </div>

      {/* Content */}
      <div className="p-4 pt-3 flex flex-col gap-3 flex-1">
        <p className="eyebrow">{listing.category}</p>
        <h3 className="-mt-2 font-display text-lg font-bold text-ink leading-snug line-clamp-2">
          {listing.title}
        </h3>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <PricePlate amount={listing.price} size="sm" />
          {listing.seller_verified && <VerifiedBadge />}
        </div>
      </div>
    </div>
  );
}
