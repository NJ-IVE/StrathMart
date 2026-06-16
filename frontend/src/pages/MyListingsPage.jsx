import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_COLORS = {
  draft:   'bg-gray-100 text-gray-600 border-gray-200',
  active:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  sold:    'bg-blue-50 text-blue-700 border-blue-200',
  removed: 'bg-red-50 text-red-600 border-red-200',
};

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
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10 mb-20">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">My Listings</h1>
            <p className="text-sm text-gray-500 mt-0.5">{listings.length} listing{listings.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={() => navigate('/listings/create')}
            className="bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-800 transition-colors"
          >
            + New listing
          </button>
        </div>

        {loading && (
          <div className="flex flex-col gap-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse flex gap-4">
                <div className="w-20 h-20 bg-gray-100 rounded-lg flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-4 bg-gray-100 rounded w-2/3" />
                  <div className="h-3 bg-gray-100 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
        )}

        {!loading && !error && listings.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <span className="text-4xl">📦</span>
            <p className="mt-4 text-sm text-gray-500">You have no listings yet.</p>
            <button
              onClick={() => navigate('/listings/create')}
              className="mt-4 text-sm text-emerald-700 hover:underline"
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
                <div key={listing.listing_id} className="bg-white border border-gray-200 rounded-xl p-4 flex gap-4">
                  {/* Thumbnail */}
                  <div
                    onClick={() => navigate(`/listings/${listing.listing_id}`)}
                    className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 cursor-pointer flex items-center justify-center text-gray-300 text-2xl"
                  >
                    {imageUrl ? (
                      <img src={imageUrl} alt={listing.title} className="w-full h-full object-cover" />
                    ) : '📦'}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        onClick={() => navigate(`/listings/${listing.listing_id}`)}
                        className="text-sm font-semibold text-gray-900 truncate cursor-pointer hover:text-emerald-700 transition-colors"
                      >
                        {listing.title}
                      </h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 ${STATUS_COLORS[listing.status] || STATUS_COLORS.draft}`}>
                        {listing.status}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-gray-900 mt-1">KSh {Number(listing.price).toLocaleString()}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{listing.category}</p>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {listing.status === 'draft' && (
                        <button
                          onClick={() => navigate(`/listings/${listing.listing_id}/edit`)}
                          disabled={isUpdating}
                          className="text-xs border border-gray-200 text-gray-600 px-3 py-1 rounded-lg hover:border-gray-300 transition-colors disabled:opacity-50"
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
                          className="text-xs border border-red-200 text-red-500 px-3 py-1 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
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
