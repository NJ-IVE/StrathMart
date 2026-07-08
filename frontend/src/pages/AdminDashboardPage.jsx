import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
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

  const TAB_CLS = (t) => `px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
    tab === t ? 'border-emerald-700 text-emerald-700' : 'border-transparent text-gray-500 hover:text-gray-700'
  }`;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10 mb-20">
        <h1 className="text-xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-6">
          <button className={TAB_CLS('applications')} onClick={() => setTab('applications')}>
            Seller Applications {applications.length > 0 && <span className="ml-1 text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">{applications.length}</span>}
          </button>
          <button className={TAB_CLS('listings')} onClick={() => setTab('listings')}>
            Listings
          </button>
          <button
            onClick={() => window.location.assign('/admin/analytics')}
            className="px-4 py-2 text-sm font-medium border-b-2 border-transparent text-gray-500 hover:text-gray-700 transition-colors"
          >
            Analytics
          </button>
        </div>

        {/* Applications tab */}
        {tab === 'applications' && (
          <>
            <div className="flex justify-end mb-4">
              <button onClick={fetchApplications} className="text-xs border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg hover:border-gray-300 transition-colors">Refresh</button>
            </div>
            {actionMessage && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                <p className="text-sm text-emerald-700">{actionMessage}</p>
              </div>
            )}
            {appLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-white border border-gray-200 rounded-xl p-5 animate-pulse flex flex-col gap-3">
                    <div className="h-4 bg-gray-100 rounded w-2/3" />
                    <div className="h-32 bg-gray-100 rounded" />
                    <div className="flex gap-2"><div className="flex-1 h-9 bg-gray-100 rounded-lg" /><div className="flex-1 h-9 bg-gray-100 rounded-lg" /></div>
                  </div>
                ))}
              </div>
            )}
            {!appLoading && appError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{appError}</p>}
            {!appLoading && !appError && applications.length === 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                <span className="text-4xl">✅</span>
                <p className="mt-4 text-sm text-gray-500">No pending applications.</p>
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
              <button onClick={fetchListings} className="text-xs border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg hover:border-gray-300 transition-colors">Refresh</button>
            </div>
            {listLoading && <p className="text-sm text-gray-400 py-8 text-center">Loading listings…</p>}
            {!listLoading && listError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{listError}</p>}
            {!listLoading && !listError && listings.length === 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                <span className="text-4xl">📦</span>
                <p className="mt-4 text-sm text-gray-500">No active listings on the platform.</p>
              </div>
            )}
            {!listLoading && !listError && listings.length > 0 && (
              <div className="flex flex-col gap-3">
                {listings.map(listing => (
                  <div key={listing.listing_id} className="bg-white border border-gray-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{listing.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        KSh {Number(listing.price).toLocaleString()} · {listing.category} · {listing.seller_name}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveListing(listing.listing_id)}
                      disabled={removing === listing.listing_id}
                      className="flex-shrink-0 text-xs border border-red-200 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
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
