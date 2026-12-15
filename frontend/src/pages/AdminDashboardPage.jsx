import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { Icon } from '../components/ui';
import SellerApplicationCard from '../components/SellerApplicationCard';
import api from '../services/api';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('applications');

  const [applications, setApplications] = useState([]);
  const [appLoading, setAppLoading] = useState(true);
  const [appError, setAppError] = useState('');
  const [processing, setProcessing] = useState(null);
  const [actionMessage, setActionMessage] = useState('');

  const [listings, setListings] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [removing, setRemoving] = useState(null);

  useEffect(() => { fetchApplications(); }, []);
  useEffect(() => { if (tab === 'listings' && listings.length === 0) fetchListings(); }, [tab]);

  async function fetchApplications() {
    setAppLoading(true); setAppError('');
    try {
      const res = await api.get('/api/admin/applications');
      const data = res.data;
      setApplications(Array.isArray(data) ? data : (data.applications || data.sellers || []));
    } catch { setAppError('Could not load pending applications.'); }
    finally { setAppLoading(false); }
  }

  async function fetchListings() {
    setListLoading(true); setListError('');
    try {
      const res = await api.get('/api/admin/listings');
      setListings(res.data.listings || []);
    } catch { setListError('Could not load listings.'); }
    finally { setListLoading(false); }
  }

  async function handleApprove(sellerId) {
    setProcessing(sellerId); setActionMessage('');
    try {
      await api.put(`/api/admin/applications/${sellerId}/approve`);
      setActionMessage('Seller approved. M-Pesa deposit prompt sent.');
      setApplications(prev => prev.filter(s => s.seller_id !== sellerId));
    } catch (err) { setActionMessage(err.response?.data?.error || 'Approval failed.'); }
    finally { setProcessing(null); }
  }

  async function handleApproveBypass(sellerId) {
    setProcessing(sellerId); setActionMessage('');
    try {
      await api.put(`/api/admin/applications/${sellerId}/approve`, { bypass_deposit: true });
      setActionMessage('Seller approved with deposit waived. They can publish listings immediately.');
      setApplications(prev => prev.filter(s => s.seller_id !== sellerId));
    } catch (err) { setActionMessage(err.response?.data?.error || 'Approval failed.'); }
    finally { setProcessing(null); }
  }

  async function handleReject(sellerId) {
    setProcessing(sellerId); setActionMessage('');
    try {
      await api.put(`/api/admin/applications/${sellerId}/reject`);
      setActionMessage('Application rejected.');
      setApplications(prev => prev.filter(s => s.seller_id !== sellerId));
    } catch (err) { setActionMessage(err.response?.data?.error || 'Rejection failed.'); }
    finally { setProcessing(null); }
  }

  async function handleRemoveListing(listingId) {
    if (!window.confirm('Remove this listing from the platform?')) return;
    setRemoving(listingId);
    try {
      await api.patch(`/api/listings/${listingId}/status`, { status: 'removed' });
      setListings(prev => prev.filter(l => l.listing_id !== listingId));
    } catch (err) { alert(err.response?.data?.error || 'Remove failed.'); }
    finally { setRemoving(null); }
  }

  const TAB_CLS = (t) => `inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
    tab === t ? 'bg-ink text-cream' : 'text-ink hover:bg-soft'
  }`;

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10 mb-20">
        <h1 className="h-display text-3xl md:text-4xl mb-6">Admin Dashboard</h1>

        {/* Tabs */}
        <div className="mb-6 inline-flex flex-wrap gap-1 rounded-full bg-card p-1 ring-1 ring-line">
          <button className={TAB_CLS('applications')} onClick={() => setTab('applications')}>
            Seller Applications {applications.length > 0 && <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-ink">{applications.length}</span>}
          </button>
          <button className={TAB_CLS('listings')} onClick={() => setTab('listings')}>
            Listings
          </button>
          <button
            onClick={() => window.location.assign('/admin/analytics')}
            className="inline-flex min-h-[40px] items-center rounded-full px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-soft"
          >
            Analytics
          </button>
        </div>

        {/* Applications tab */}
        {tab === 'applications' && (
          <>
            <div className="flex justify-end mb-4">
              <button onClick={fetchApplications} className="btn btn-ghost btn-sm text-xs px-3 py-1.5">Refresh</button>
            </div>
            {actionMessage && (
              <div className="alert alert-ok mb-4">
                <p className="text-sm text-ink">{actionMessage}</p>
              </div>
            )}
            {appLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="card p-5 animate-pulse flex flex-col gap-3">
                    <div className="h-4 bg-soft rounded w-2/3" />
                    <div className="h-32 bg-soft rounded" />
                    <div className="flex gap-2"><div className="flex-1 h-9 bg-soft rounded-xl" /><div className="flex-1 h-9 bg-soft rounded-xl" /></div>
                  </div>
                ))}
              </div>
            )}
            {!appLoading && appError && <p className="alert alert-error">{appError}</p>}
            {!appLoading && !appError && applications.length === 0 && (
              <div className="card p-12 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft text-ink"><Icon name="check" size={28} /></span>
                <p className="mt-4 text-sm text-muted">No pending applications.</p>
              </div>
            )}
            {!appLoading && !appError && applications.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {applications.map(seller => (
                  <SellerApplicationCard key={seller.seller_id} seller={seller} onApprove={handleApprove} onApproveBypass={handleApproveBypass} onReject={handleReject} processing={processing} />
                ))}
              </div>
            )}
          </>
        )}

        {/* Listings tab */}
        {tab === 'listings' && (
          <>
            <div className="flex justify-end mb-4">
              <button onClick={fetchListings} className="btn btn-ghost btn-sm text-xs px-3 py-1.5">Refresh</button>
            </div>
            {listLoading && <p className="text-sm text-muted py-8 text-center">Loading listings…</p>}
            {!listLoading && listError && <p className="alert alert-error">{listError}</p>}
            {!listLoading && !listError && listings.length === 0 && (
              <div className="card p-12 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft text-ink"><Icon name="box" size={28} /></span>
                <p className="mt-4 text-sm text-muted">No active listings on the platform.</p>
              </div>
            )}
            {!listLoading && !listError && listings.length > 0 && (
              <div className="flex flex-col gap-3">
                {listings.map(listing => (
                  <div key={listing.listing_id} className="card px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{listing.title}</p>
                      <p className="text-xs text-muted mt-0.5">
                        KSh {Number(listing.price).toLocaleString()} · {listing.category} · {listing.seller_name}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveListing(listing.listing_id)}
                      disabled={removing === listing.listing_id}
                      className="btn btn-danger btn-sm flex-shrink-0 text-xs px-3 py-1.5"
                    >
                      {removing === listing.listing_id ? '…' : 'Remove'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
