export default function PaymentRequestBubble({ message, isOwn, onPay, paying }) {
  const meta = message.message_meta || {};
  const offerAmount = meta.offer_amount || 0;
  const offerStatus = meta.offer_status || 'pending';

  const time = new Date(message.created_at).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className="max-w-xs lg:max-w-md bg-white border-2 border-emerald-200 rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">💳</span>
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Payment Request</span>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">KSh {Number(offerAmount).toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-0.5">Agreed price</p>
        </div>
        {offerStatus === 'pending' && !isOwn && (
          <button
            onClick={onPay}
            disabled={paying}
            className="w-full bg-emerald-700 text-white py-2 rounded-xl text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {paying ? 'Initiating payment…' : 'Pay with M-Pesa'}
          </button>
        )}
        {offerStatus === 'accepted' && (
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg text-center">
            ✓ Payment confirmed
          </span>
        )}
        {offerStatus === 'pending' && isOwn && (
          <span className="text-xs text-gray-400 text-center">Awaiting buyer payment</span>
        )}
        <p className="text-xs text-gray-400 text-right">{time}</p>
      </div>
    </div>
  );
}
