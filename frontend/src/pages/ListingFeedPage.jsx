import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import ListingCard from '../components/ListingCard';
import api from '../services/api';

const CATEGORIES = ['All', 'Textbooks', 'Electronics', 'Clothing', 'Services', 'Food', 'Other'];
const CONDITIONS = [
  { label: 'All conditions', value: '' },
  { label: 'New', value: 'new' },
  { label: 'Used', value: 'used' },
  { label: 'Refurbished', value: 'refurbished' },
];

export default function ListingFeedPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [condition, setCondition] = useState('');

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Only send params supported by the backend: search, category, minPrice, maxPrice
      // condition is NOT supported server-side — filtered client-side below
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== 'All') params.category = category;
      const res = await api.get('/api/listings', { params });
      // Backend returns { listings: [...] }
      const data = res.data;
      let rows = Array.isArray(data) ? data : (data.listings || []);
      // Client-side condition filter (backend has no condition param)
      if (condition) rows = rows.filter((l) => l.condition === condition);
      setListings(rows);
    } catch {
      setError('Could not load listings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [search, category, condition]);

  useEffect(() => {
    const timer = setTimeout(fetchListings, search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchListings, search]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Search bar */}
        <div className="mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search listings…"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white"
          />
        </div>

        {/* Filters row */}
        <div className="flex flex-wrap gap-3 mb-8 items-center">
          {/* Category pills */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                  category === cat
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          {/* Condition select */}
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="text-xs border border-gray-200 rounded-full px-3 py-1.5 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        {/* States */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-video bg-gray-100" />
                <div className="p-4 flex flex-col gap-2">
                  <div className="h-4 bg-gray-100 rounded w-3/4" />
                  <div className="h-4 bg-gray-100 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
        )}

        {!loading && !error && listings.length === 0 && (
          <div className="text-center py-20">
            <span className="text-4xl">🔍</span>
            <p className="mt-4 text-gray-500 text-sm">No listings found.</p>
            {(search || category !== 'All' || condition) && (
              <button
                onClick={() => { setSearch(''); setCategory('All'); setCondition(''); }}
                className="mt-3 text-sm text-emerald-700 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!loading && !error && listings.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.map((listing) => (
              <ListingCard key={listing.listing_id} listing={listing} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
