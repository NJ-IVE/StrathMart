import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ListingCard from '../components/ListingCard';
import api from '../services/api';
import { EmptyState, Icon } from '../components/ui';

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
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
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
    <div className="min-h-screen bg-cream">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-10">

        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h1 className="h-display text-4xl md:text-5xl">
            What&apos;s on <span className="hand-underline">offer</span>
          </h1>
          {!loading && !error && (
            <span className="sticker">
              {listings.length} {listings.length === 1 ? 'listing' : 'listings'}
            </span>
          )}
        </div>

        {/* Search bar */}
        <div className="relative mb-5">
          <Icon name="search" size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search listings…"
            className="field rounded-full py-4 pl-[3.25rem] text-base shadow-float"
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
                className={`min-h-[38px] rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  category === cat
                    ? 'bg-ink text-cream'
                    : 'bg-card text-ink border border-line hover:border-ink/40'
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
            className="min-h-[38px] cursor-pointer rounded-full border-2 border-dashed border-ink/40 bg-card px-4 py-1.5 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent"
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
              <div key={i} className="card overflow-hidden animate-pulse">
                <div className="m-2 mb-0 aspect-[4/3] skeleton rounded-[16px]" />
                <div className="p-4 flex flex-col gap-2">
                  <div className="h-4 bg-soft rounded w-3/4" />
                  <div className="h-4 bg-soft rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <EmptyState icon="warning" title="Couldn’t load listings" text={error}>
            <button onClick={fetchListings} className="btn btn-ink">Try again</button>
          </EmptyState>
        )}

        {!loading && !error && listings.length === 0 && (
          <EmptyState icon="search" title="No listings found" text="Try another search or category.">
            {(search || category !== 'All' || condition) && (
              <button
                onClick={() => { setSearch(''); setCategory('All'); setCondition(''); }}
                className="btn btn-ink"
              >
                Clear filters
              </button>
            )}
          </EmptyState>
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
