import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Icon, PricePlate } from '../components/ui';
import { STATUS_STYLES } from '../lib/labels';
import api from '../services/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const VALID_TRANSITIONS = {
  draft:  ['active'],
  active: ['sold', 'removed'],
  sold:   [],
  removed:[],
};

export default function MyListingsPage() {
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    async function fetchMyListings() {
      try {
        const res = await api.get('/api/listings/my');
        const data = res.data;
        setListings(Array.isArray(data) ? data : (data.listings || []));
      } catch {
        setError('Could not load your listings.');
      } finally {
        setLoading(false);
      }
    }
    fetchMyListings();
  }, []);

  async function handleStatusChange(listingId, newStatus) {
    setUpdating(listingId);
    try {
      await api.patch(`/api/listings/${listingId}/status`, { status: newStatus });
      setListings((prev) =>
        prev.map((l) => l.listing_id === listingId ? { ...l, status: newStatus } : l)
      );
    } catch (err) {
      alert(err.response?.data?.error || 'Status update failed.');
    } finally {
      setUpdating(null);
    }
  }

  async function handleDelete(listingId) {
    if (!window.confirm('Delete this listing? This cannot be undone.')) return;
    setUpdating(listingId);
    try {
      await api.delete(`/api/listings/${listingId}`);
      setListings((prev) => prev.filter((l) => l.listing_id !== listingId));
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed.');
    } finally {
      setUpdating(null);
    }
  }

  function resolveFirstImage(images) {
    const arr = Array.isArray(images) ? images : [];
    if (arr.length === 0) return null;
    const p = arr[0];
    if (p.startsWith('http')) return p;
    return `${API_URL}/uploads/${p.replace(/^.*[\\/]/, '')}`;
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10 mb-20">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="h-display text-3xl md:text-4xl">My Listings</h1>
            <p className="text-sm text-muted mt-0.5">{listings.length} listing{listings.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={() => navigate('/listings/create')}
            className="btn btn-accent px-4 py-2 text-sm"
          >
            + New listing
          </button>
        </div>

        {loading && (
          <div className="flex flex-col gap-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="card p-4 animate-pulse flex gap-4">
                <div className="w-24 h-24 skeleton rounded-2xl flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-4 bg-soft rounded w-2/3" />
                  <div className="h-3 bg-soft rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <p className="alert alert-error">{error}</p>
        )}

        {!loading && !error && listings.length === 0 && (
          <div className="card p-12 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft text-ink"><Icon name="box" size={28} /></span>
            <p className="mt-4 text-sm text-muted">You have no listings yet.</p>
            <button
              onClick={() => navigate('/listings/create')}
              className="mt-4 text-sm link"
            >
              Create your first listing
            </button>
          </div>
        )}

        {!loading && !error && listings.length > 0 && (
          <div className="flex flex-col gap-3">
            {listings.map((listing) => {
              const imageUrl = resolveFirstImage(listing.images);
              const transitions = VALID_TRANSITIONS[listing.status] || [];
              const isUpdating = updating === listing.listing_id;

              return (
                <div key={listing.listing_id} className="card p-4 flex gap-4">
                  {/* Thumbnail */}
                  <div
                    onClick={() => navigate(`/listings/${listing.listing_id}`)}
                    className="w-24 h-24 rounded-2xl overflow-hidden bg-soft flex-shrink-0 cursor-pointer flex items-center justify-center text-ink/25 text-2xl"
                  >
                    {imageUrl ? (
                      <img src={imageUrl} alt={listing.title} className="w-full h-full object-cover" />
                    ) : <Icon name="box" size={28} strokeWidth={1.5} />}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        onClick={() => navigate(`/listings/${listing.listing_id}`)}
                        className="font-display text-lg font-bold text-ink truncate cursor-pointer hover:underline decoration-accent decoration-2 underline-offset-4"
                      >
                        {listing.title}
                      </h3>
                      <span className={`rounded-lg px-2.5 py-0.5 font-display text-xs font-bold capitalize -rotate-2 flex-shrink-0 ${STATUS_STYLES[listing.status] || STATUS_STYLES.draft}`}>
                        {listing.status}
                      </span>
                    </div>
                    <div className="mt-2"><PricePlate amount={listing.price} size="sm" tilt={false} /></div>
                    <p className="text-xs text-muted mt-0.5">{listing.category}</p>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {listing.status === 'draft' && (
                        <button
                          onClick={() => navigate(`/listings/${listing.listing_id}/edit`)}
                          disabled={isUpdating}
                          className="btn btn-ghost btn-sm text-xs px-3 py-1"
                        >
                          Edit
                        </button>
                      )}
                      {transitions.map((next) => (
                        <button
                          key={next}
                          onClick={() => handleStatusChange(listing.listing_id, next)}
                          disabled={isUpdating}
                          className={`text-xs px-3 py-1 rounded-lg border font-medium transition-colors disabled:opacity-50 ${
                            next === 'removed'
                              ? 'border-red-200 text-red-600 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {isUpdating ? '…' : next === 'active' ? 'Publish' : next === 'sold' ? 'Mark sold' : 'Remove'}
                        </button>
                      ))}
                      {listing.status === 'draft' && (
                        <button
                          onClick={() => handleDelete(listing.listing_id)}
                          disabled={isUpdating}
                          className="btn btn-danger btn-sm text-xs px-3 py-1"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
