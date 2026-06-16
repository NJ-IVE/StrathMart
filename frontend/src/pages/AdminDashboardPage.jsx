import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import SellerApplicationCard from '../components/SellerApplicationCard';
import api from '../services/api';

export default function AdminDashboardPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(null);
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    fetchApplications();
  }, []);

  async function fetchApplications() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/admin/applications');
      // Handle both { applications: [...] } and direct array
      const data = res.data;
      setApplications(Array.isArray(data) ? data : (data.applications || data.sellers || []));
    } catch {
      setError('Could not load pending applications.');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(sellerId) {
    setProcessing(sellerId);
    setActionMessage('');
    try {
      await api.put(`/api/admin/applications/${sellerId}/approve`);
      setActionMessage('Seller approved. M-Pesa deposit prompt sent.');
      setApplications((prev) => prev.filter((s) => s.seller_id !== sellerId));
    } catch (err) {
      setActionMessage(err.response?.data?.error || 'Approval failed.');
    } finally {
      setProcessing(null);
    }
  }

  async function handleReject(sellerId) {
    setProcessing(sellerId);
    setActionMessage('');
    try {
      await api.put(`/api/admin/applications/${sellerId}/reject`);
      setActionMessage('Application rejected.');
      setApplications((prev) => prev.filter((s) => s.seller_id !== sellerId));
    } catch (err) {
      setActionMessage(err.response?.data?.error || 'Rejection failed.');
    } finally {
      setProcessing(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10 mb-20">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-sm text-gray-500 mt-0.5">Pending seller verification applications</p>
          </div>
          <button
            onClick={fetchApplications}
            className="text-xs border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg hover:border-gray-300 transition-colors"
          >
            Refresh
          </button>
        </div>

        {actionMessage && (
          <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
            <p className="text-sm text-emerald-700">{actionMessage}</p>
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl p-5 animate-pulse flex flex-col gap-3">
                <div className="h-4 bg-gray-100 rounded w-2/3" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
                <div className="h-32 bg-gray-100 rounded" />
                <div className="flex gap-2">
                  <div className="flex-1 h-9 bg-gray-100 rounded-lg" />
                  <div className="flex-1 h-9 bg-gray-100 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
        )}

        {!loading && !error && applications.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <span className="text-4xl">✅</span>
            <p className="mt-4 text-sm text-gray-500">No pending applications.</p>
          </div>
        )}

        {!loading && !error && applications.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {applications.map((seller) => (
              <SellerApplicationCard
                key={seller.seller_id}
                seller={seller}
                onApprove={handleApprove}
                onReject={handleReject}
                processing={processing}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
