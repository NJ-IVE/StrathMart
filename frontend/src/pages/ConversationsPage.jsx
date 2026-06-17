import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';

export default function ConversationsPage() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchConversations() {
      try {
        const res = await api.get('/api/chat/conversations');
        setConversations(res.data.conversations || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load conversations.');
      } finally {
        setLoading(false);
      }
    }
    fetchConversations();
  }, []);

  function formatTime(dateStr) {
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return d.toLocaleDateString('en-GB', { weekday: 'short' });
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  function isPaymentRequest(meta) {
    return meta?.type === 'payment_request';
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-10 mb-20">
        <h1 className="text-xl font-bold text-gray-900 mb-6">Messages</h1>

        {loading && (
          <div className="flex flex-col gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 flex gap-3 animate-pulse">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-4 bg-gray-100 rounded w-1/3" />
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
        )}

        {!loading && !error && conversations.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <span className="text-4xl">💬</span>
            <p className="mt-4 text-sm text-gray-500">No conversations yet.</p>
            <p className="text-xs text-gray-400 mt-1">Buyers who message about your listings will appear here.</p>
          </div>
        )}

        {!loading && !error && conversations.length > 0 && (
          <div className="flex flex-col gap-2">
            {conversations.map((conv) => (
              <div
                key={`${conv.listing_id}-${conv.buyer_id}`}
                onClick={() => navigate(`/chat/${conv.listing_id}?buyerId=${conv.buyer_id}`)}
                className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3 cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold text-sm flex-shrink-0">
                  {conv.buyer_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{conv.buyer_name}</p>
                    <p className="text-xs text-gray-400 flex-shrink-0">{formatTime(conv.last_message_at)}</p>
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-0.5">{conv.listing_title}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {isPaymentRequest(conv.message_meta)
                      ? `💳 Payment request — KSh ${Number(conv.message_meta.offer_amount).toLocaleString()}`
                      : conv.last_message || '…'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
