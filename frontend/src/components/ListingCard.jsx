import { useNavigate } from 'react-router-dom';
import VerifiedBadge from './VerifiedBadge';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const CONDITION_LABELS = { new: 'New', used: 'Used', refurbished: 'Refurbished' };
const CONDITION_COLORS = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  used: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  refurbished: 'bg-purple-50 text-purple-700 border-purple-200',
};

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
      className="bg-white border border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all flex flex-col"
    >
      {/* Image */}
      <div className="aspect-video bg-gray-100 overflow-hidden flex-shrink-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={listing.title}
            className="w-full h-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
          />
        ) : null}
        <div
          className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-300 text-3xl"
          style={{ display: imageUrl ? 'none' : 'flex' }}
        >
          📦
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2 flex-1">
            {listing.title}
          </h3>
        </div>
        <p className="text-base font-bold text-gray-900">
          KSh {Number(listing.price).toLocaleString()}
        </p>
        <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
            {listing.category}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full border ${CONDITION_COLORS[conditionKey] || CONDITION_COLORS.used}`}>
            {CONDITION_LABELS[conditionKey] || conditionKey}
          </span>
          {listing.seller_verified && <VerifiedBadge />}
        </div>
      </div>
    </div>
  );
}
