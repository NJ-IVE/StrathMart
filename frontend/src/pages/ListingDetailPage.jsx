import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import VerifiedBadge from '../components/VerifiedBadge';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function resolveImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith('http')) return imagePath;
  const filename = imagePath.replace(/^.*[\\/]/, '');
  return `${API_URL}/uploads/${filename}`;
}

const CONDITION_LABELS = { new: 'New', used: 'Used', refurbished: 'Refurbished' };
const CONDITION_COLORS = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  used: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  refurbished: 'bg-purple-50 text-purple-700 border-purple-200',
};

export default function ListingDetailPage() {
  const { listingId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    async function fetchListing() {
      try {
        const res = await api.get(`/api/listings/${listingId}`);
        // Handle both { listing: {...} } and direct object responses
        const data = res.data;
        setListing(data.listing || data);
      } catch (err) {
        if (err.response?.status === 404) {
          setError('This listing does not exist or has been removed.');
        } else {
          setError('Could not load this listing. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    }
    fetchListing();
  }, [listingId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-10 animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="aspect-video bg-gray-200 rounded-xl" />
            <div className="flex flex-col gap-4">
              <div className="h-6 bg-gray-200 rounded w-3/4" />
              <div className="h-8 bg-gray-200 rounded w-1/3" />
              <div className="h-4 bg-gray-200 rounded w-full" />
              <div className="h-4 bg-gray-200 rounded w-4/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-16 text-center">
          <span className="text-4xl">⚠️</span>
          <p className="mt-4 text-gray-500 text-sm">{error}</p>
          <button onClick={() => navigate('/listings')} className="mt-4 text-sm text-emerald-700 hover:underline">
            Back to listings
          </button>
        </div>
      </div>
    );
  }

  if (!listing) return null;

  const images = Array.isArray(listing.images) ? listing.images : [];
  const imageUrls = images.map(resolveImageUrl).filter(Boolean);
  const isOwner = user && listing.seller_user_id && user.id === listing.seller_user_id;
  const canChat = user && !isOwner;
  const conditionKey = listing.condition || 'used';
  // Show verified badge only if the API confirms seller is verified
  const isVerified = listing.can_publish === true || listing.verification_status === 'approved';

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-10">

        {/* Back link */}
        <button
          onClick={() => navigate('/listings')}
          className="text-sm text-gray-500 hover:text-emerald-700 transition-colors mb-6 inline-flex items-center gap-1"
        >
          ← Back to listings
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

          {/* Image gallery */}
          <div className="flex flex-col gap-3">
            <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden">
              {imageUrls.length > 0 ? (
                <img
                  src={imageUrls[activeImage]}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-5xl text-gray-300">📦</div>
              )}
            </div>
            {imageUrls.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {imageUrls.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                      i === activeImage ? 'border-emerald-500' : 'border-transparent'
                    }`}
                  >
                    <img src={url} alt={`View ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                {listing.category}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full border ${CONDITION_COLORS[conditionKey] || CONDITION_COLORS.used}`}>
                {CONDITION_LABELS[conditionKey] || conditionKey}
              </span>
              {isVerified && <VerifiedBadge />}
            </div>

            <h1 className="text-2xl font-bold text-gray-900 leading-snug">{listing.title}</h1>
            <p className="text-3xl font-bold text-gray-900">KSh {Number(listing.price).toLocaleString()}</p>

            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{listing.description}</p>

            {/* Seller row */}
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-1">Listed by</p>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold text-sm">
                  {listing.seller_name ? listing.seller_name[0].toUpperCase() : '?'}
                </div>
                <span className="text-sm font-medium text-gray-800">{listing.seller_name || 'Unknown seller'}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-2">
              {canChat && (
                <button
                  onClick={() => navigate(`/chat/${listingId}`)}
                  className="bg-emerald-700 text-white py-3 rounded-xl font-medium hover:bg-emerald-800 transition-colors text-sm"
                >
                  Chat with Seller
                </button>
              )}
              {!user && (
                <button
                  onClick={() => navigate('/#signin')}
                  className="bg-emerald-700 text-white py-3 rounded-xl font-medium hover:bg-emerald-800 transition-colors text-sm"
                >
                  Sign in to contact seller
                </button>
              )}
              {isOwner && (
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/listings/${listingId}/edit`)}
                    className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-xl text-sm font-medium hover:border-emerald-400 transition-colors"
                  >
                    Edit listing
                  </button>
                </div>
              )}
            </div>

            {/* Listed date */}
            <p className="text-xs text-gray-400">
              Listed {new Date(listing.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
