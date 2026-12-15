import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ChatBubble from '../components/ChatBubble';
import PaymentRequestBubble from '../components/PaymentRequestBubble';
import { useAuth } from '../hooks/useAuth';
import { getSocket } from '../services/socket';
import api from '../services/api';
import { BackButton, EmptyState, Icon, PricePlate } from '../components/ui';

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
      <div className="min-h-screen bg-cream"><Navbar />
        <div className="max-w-xl mx-auto px-4 py-16">
          <EmptyState icon="user" text="You must be signed in to view this conversation." />
        </div>
      </div>
    );
  }

  if (isSeller && !buyerId) {
    return (
      <div className="min-h-screen bg-cream"><Navbar />
        <div className="max-w-xl mx-auto px-4 py-16">
          <EmptyState icon="chat" text="No conversation selected. A buyer ID is required in the URL." />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-cream"><Navbar />
        <div className="max-w-xl mx-auto px-4 py-16">
          <EmptyState icon="warning" text={loadError}>
            <button onClick={() => navigate('/listings')} className="btn btn-ink">Back to listings</button>
          </EmptyState>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <Navbar />
      <div className="sticky top-[76px] z-10 border-b border-line bg-cream/95 backdrop-blur px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <BackButton onClick={() => navigate(-1)} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Chat about</p>
            <h2 className="truncate text-lg font-bold text-ink leading-tight">{listing?.title || 'Loading…'}</h2>
          </div>
          {listing && <PricePlate amount={listing.price} size="sm" />}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-3 max-w-2xl w-full mx-auto">
        {loadingHistory && (
          <div className="flex justify-center py-8">
            <span className="text-sm text-muted">Loading messages…</span>
          </div>
        )}
        {!loadingHistory && messages.length === 0 && (
          <div className="flex flex-col items-center py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-soft text-ink"><Icon name="chat" size={26} /></span>
            <p className="mt-3 text-sm text-muted">No messages yet. Start the conversation.</p>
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

      <div className="sticky bottom-0 bg-ink px-4 pb-4 pt-0">
        <div className="zigzag -mx-4 mb-3" aria-hidden="true" />
        <div className="max-w-2xl mx-auto flex flex-col gap-2">
          {sendError && (
            <p className="alert alert-error text-xs">{sendError}</p>
          )}
          {isSeller && showPaymentForm && (
            <div className="flex items-center gap-2 rounded-full bg-cream py-1.5 pl-4 pr-1.5">
              <span className="font-display text-sm font-bold text-ink whitespace-nowrap">KSh</span>
              <input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} placeholder="Enter agreed amount" min="1" className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none text-ink" />
              <button onClick={() => setShowPaymentForm(false)} className="px-2 text-xs font-semibold text-muted hover:text-ink">Cancel</button>
              <button onClick={sendPaymentRequest} className="btn btn-accent btn-sm">Send request</button>
            </div>
          )}
          <div className="flex gap-2 items-end">
            {isSeller && !showPaymentForm && (
              <button onClick={() => setShowPaymentForm(true)} className="btn btn-accent flex-shrink-0 px-4" title="Request payment">
                <Icon name="card" size={18} /> <span className="hidden sm:inline">Request payment</span>
              </button>
            )}
            <textarea value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={handleKeyDown} placeholder="Type a message… (Enter to send)" rows={1} className="field flex-1 resize-none rounded-3xl border-0" />
            <button onClick={sendMessage} disabled={!newMessage.trim()} aria-label="Send" className="btn btn-accent flex-shrink-0 h-[46px] w-[46px] p-0"><Icon name="send" size={20} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
