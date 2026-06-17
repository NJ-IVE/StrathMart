import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ChatBubble from '../components/ChatBubble';
import PaymentRequestBubble from '../components/PaymentRequestBubble';
import { useAuth } from '../hooks/useAuth';
import { getSocket } from '../services/socket';
import api from '../services/api';

export default function ChatPage() {
  const { listingId } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const isSeller = user?.role === 'seller';
  const buyerId = isSeller ? searchParams.get('buyerId') : user?.id;

  const [listing, setListing] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paying, setPaying] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [sendError, setSendError] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const bottomRef = useRef(null);
  const socketRef = useRef(null);

  const sellerId = listing?.seller_user_id || null;
  const receiverId = isSeller ? buyerId : sellerId;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    async function fetchListing() {
      try {
        const res = await api.get(`/api/listings/${listingId}`);
        setListing(res.data.listing || res.data);
      } catch {
        setLoadError('Could not load this listing.');
      }
    }
    fetchListing();
  }, [listingId]);

  useEffect(() => {
    if (!buyerId) return;
    async function fetchHistory() {
      setLoadingHistory(true);
      try {
        const res = await api.get(`/api/chat/${listingId}/messages`, {
          params: { buyerId },
        });
        const data = res.data;
        setMessages(Array.isArray(data) ? data : (data.messages || []));
      } catch {
        setLoadError('Could not load message history.');
      } finally {
        setLoadingHistory(false);
      }
    }
    fetchHistory();
  }, [listingId, buyerId]);

  useEffect(() => {
    if (!buyerId || !listing) return;
    const socket = getSocket();
    socketRef.current = socket;

    // Refresh auth token in case it changed since socket was created
    socket.auth = { token: localStorage.getItem('strathmart_token') };

    function onConnect() {
      socket.emit('join_room', { listingId, buyerId });
    }

    socket.on('connect', onConnect);
    socket.on('new_message', (msg) => setMessages((prev) => [...prev, msg]));
    socket.on('payment_request_received', (msg) => setMessages((prev) => [...prev, msg]));
    socket.on('chat_error', ({ message }) => setSendError(message || 'A chat error occurred.'));

    if (!socket.connected) {
      socket.connect();
    } else {
      socket.emit('join_room', { listingId, buyerId });
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('new_message');
      socket.off('payment_request_received');
      socket.off('chat_error');
    };
  }, [listingId, buyerId, listing]);

  const sendMessage = useCallback(() => {
    if (!newMessage.trim() || !receiverId) return;
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('send_message', { listingId, buyerId, receiverId, messageBody: newMessage.trim() });
    setNewMessage('');
    setSendError('');
  }, [newMessage, listingId, buyerId, receiverId]);

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function sendPaymentRequest() {
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) { setSendError('Enter a valid amount.'); return; }
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('send_payment_request', { listingId, buyerId, receiverId, offerAmount: amount });
    setPaymentAmount('');
    setShowPaymentForm(false);
    setSendError('');
  }

  async function handlePay(message) {
    const amount = message.message_meta?.offer_amount;
    if (!amount) return;
    setPaying(true);
    setSendError('');
    try {
      const res = await api.post('/api/payments/initiate', { listing_id: listingId });
      const txId = res.data.transaction_id || listingId;
      navigate(`/transaction/${txId}`);
    } catch (err) {
      setSendError(err.response?.data?.error || 'Payment initiation failed. Please try again.');
    } finally {
      setPaying(false);
    }
  }

  function isPaymentRequest(msg) {
    return msg.message_meta?.type === 'payment_request';
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50"><Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-500 text-sm">You must be signed in to view this conversation.</p>
        </div>
      </div>
    );
  }

  if (isSeller && !buyerId) {
    return (
      <div className="min-h-screen bg-gray-50"><Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-500 text-sm">No conversation selected. A buyer ID is required in the URL.</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-gray-50"><Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-500 text-sm">{loadError}</p>
          <button onClick={() => navigate('/listings')} className="mt-4 text-sm text-emerald-700 hover:underline">Back to listings</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 sticky top-16 z-10">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600 text-lg leading-none">←</button>
        <div>
          <h2 className="text-sm font-semibold text-gray-900">{listing?.title || 'Loading…'}</h2>
          <p className="text-xs text-gray-500">KSh {listing ? Number(listing.price).toLocaleString() : '—'}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 max-w-2xl w-full mx-auto">
        {loadingHistory && (
          <div className="flex justify-center py-8">
            <span className="text-sm text-gray-400">Loading messages…</span>
          </div>
        )}
        {!loadingHistory && messages.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-gray-400">No messages yet. Start the conversation.</p>
          </div>
        )}
        {messages.map((msg) =>
          isPaymentRequest(msg) ? (
            <PaymentRequestBubble key={msg.message_id} message={msg} isOwn={msg.sender_id === user.id} onPay={() => handlePay(msg)} paying={paying} />
          ) : (
            <ChatBubble key={msg.message_id} message={msg} isOwn={msg.sender_id === user.id} />
          )
        )}
        <div ref={bottomRef} />
      </div>

      <div className="bg-white border-t border-gray-200 px-4 py-3 sticky bottom-0">
        <div className="max-w-2xl mx-auto flex flex-col gap-2">
          {sendError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-1.5">{sendError}</p>
          )}
          {isSeller && showPaymentForm && (
            <div className="flex gap-2 items-center bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              <span className="text-sm text-emerald-700 font-medium whitespace-nowrap">KSh</span>
              <input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} placeholder="Enter agreed amount" min="1" className="flex-1 bg-transparent text-sm focus:outline-none text-gray-800" />
              <button onClick={sendPaymentRequest} className="text-xs bg-emerald-700 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-800 transition-colors">Send request</button>
              <button onClick={() => setShowPaymentForm(false)} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
            </div>
          )}
          <div className="flex gap-2 items-end">
            {isSeller && !showPaymentForm && (
              <button onClick={() => setShowPaymentForm(true)} className="flex-shrink-0 text-xs border border-emerald-300 text-emerald-700 px-3 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors font-medium" title="Request payment">💳</button>
            )}
            <textarea value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={handleKeyDown} placeholder="Type a message… (Enter to send)" rows={1} className="flex-1 border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none" />
            <button onClick={sendMessage} disabled={!newMessage.trim()} className="flex-shrink-0 bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">Send</button>
          </div>
        </div>
      </div>
    </div>
  );
}
