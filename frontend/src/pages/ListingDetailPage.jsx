import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import VerifiedBadge from '../components/VerifiedBadge';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { BackButton, EmptyState, Icon, PricePlate } from '../components/ui';
import { CONDITION_LABELS, CONDITION_STYLES } from '../lib/labels';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function resolveImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith('http')) return imagePath;
  const filename = imagePath.replace(/^.*[\\/]/, '');
  return `${API_URL}/uploads/${filename}`;
}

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
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-10 animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="aspect-[4/3] skeleton rounded-[28px]" />
            <div className="flex flex-col gap-4">
              <div className="h-6 bg-soft rounded w-3/4" />
              <div className="h-8 bg-soft rounded w-1/3" />
              <div className="h-4 bg-soft rounded w-full" />
              <div className="h-4 bg-soft rounded w-4/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-xl mx-auto px-4 py-16">
          <EmptyState icon="warning" title="Listing unavailable" text={error}>
            <button onClick={() => navigate('/listings')} className="btn btn-ink">
              Back to listings
            </button>
          </EmptyState>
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
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8 md:py-10">

        {/* Back link */}
        <div className="mb-6 flex items-center gap-3">
          <BackButton onClick={() => navigate('/listings')} label="Back to listings" />
          <span className="text-sm font-semibold text-muted">Back to listings</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">

          {/* Image gallery */}
          <div className="flex flex-col gap-3">
            <div className="aspect-[4/3] bg-soft rounded-[28px] overflow-hidden ring-1 ring-line">
              {imageUrls.length > 0 ? (
                <img
                  src={imageUrls[activeImage]}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-ink/30"><Icon name="box" size={64} strokeWidth={1.3} /></div>
              )}
            </div>
            {imageUrls.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-1">
                {imageUrls.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`flex-shrink-0 w-16 h-16 rounded-2xl overflow-hidden transition ${
                      i === activeImage ? 'ring-[3px] ring-ink -rotate-3' : 'ring-1 ring-line opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt={`View ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="chip">{listing.category}</span>
              <span className={`rounded-lg px-2.5 py-0.5 font-display text-xs font-bold -rotate-2 ${CONDITION_STYLES[conditionKey] || CONDITION_STYLES.used}`}>
                {CONDITION_LABELS[conditionKey] || conditionKey}
              </span>
              {isVerified && <VerifiedBadge />}
            </div>

            <h1 className="h-display text-4xl md:text-5xl">{listing.title}</h1>
            <div>
              <PricePlate amount={listing.price} size="lg" />
            </div>

            <p className="text-[15px] text-ink/85 leading-relaxed whitespace-pre-wrap">{listing.description}</p>

            {/* Seller row */}
            <div className="card-soft flex items-center gap-3 px-4 py-3">
              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center font-display font-extrabold text-ink">
                {listing.seller_name ? listing.seller_name[0].toUpperCase() : '?'}
              </div>
              <div>
                <p className="eyebrow">Listed by</p>
                <p className="font-display text-base font-bold text-ink">{listing.seller_name || 'Unknown seller'}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              {canChat && (
                <button
                  onClick={() => navigate(`/chat/${listingId}`)}
                  className="btn btn-accent text-base"
                >
                  <Icon name="chat" size={18} /> Chat with seller
                </button>
              )}
              {!user && (
                <button
                  onClick={() => navigate('/#signin')}
                  className="btn btn-accent text-base"
                >
                  Sign in to contact seller
                </button>
              )}
              {isOwner && (
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/listings/${listingId}/edit`)}
                    className="btn btn-ghost flex-1"
                  >
                    Edit listing
                  </button>
                </div>
              )}
            </div>

            {/* Safety tip, in Njia's caution style */}
            <div className="alert-caution alert flex gap-3">
              <Icon name="warning" size={20} className="mt-0.5 flex-shrink-0 text-caution" />
              <p>
                <span className="font-bold text-caution-text">Meet on campus. </span>
                Check the item before you pay, and pay through the M-Pesa request in chat.
              </p>
            </div>

            {/* Listed date */}
            <span className="sticker self-start text-xs">
              Listed {new Date(listing.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
